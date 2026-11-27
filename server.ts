import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  GoogleGenAI,
  GenerateContentResponse,
  Type,
  ThinkingLevel,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function readAssetSafe(relPath: string, fallback: string): string {
  try {
    const fullPath = path.resolve(__dirname, relPath);
    if (fs.existsSync(fullPath)) {
      return fs.readFileSync(fullPath, 'utf-8');
    }
  } catch {
    // ignore read error and fall back
  }
  return fallback;
}

const LEARNFAST_SKILL_MD = readAssetSafe(
  'public/assets/aistudio/SKILL_805ea880.md',
  'You are LearnFast, an AI-powered personal teacher supporting English and Georgian (ქართული) across 4 explanation depths.'
);

const LEARNFAST_PLUGIN_JSON = readAssetSafe(
  'public/assets/aistudio/plugin_b1f7b3d3.json',
  '{}'
);

const LEARNFAST_OPENAI_PLUGIN_JSON = readAssetSafe(
  'public/assets/aistudio/plugin_3fb5a885.json',
  '{}'
);

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorDetails(
  err: unknown,
  fallback: string
): { message: string; statusCode?: number; statusText?: string } {
  if (!err || typeof err !== 'object') {
    return { message: fallback };
  }

  const record = err as Record<string, unknown>;
  let statusCode =
    typeof record.status === 'number'
      ? record.status
      : typeof record.statusCode === 'number'
      ? record.statusCode
      : typeof record.code === 'number'
      ? record.code
      : undefined;
  let statusText = typeof record.status === 'string' ? record.status : undefined;
  let message = err instanceof Error ? err.message || fallback : fallback;

  // Handle plain JSON or wrapped messages like: 'got status: 503 ... {"error":{...}}'
  const jsonStart = message.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(message.slice(jsonStart));
      if (parsed?.error) {
        if (typeof parsed.error.code === 'number') statusCode ??= parsed.error.code;
        if (typeof parsed.error.status === 'string') statusText ??= parsed.error.status;
        if (parsed.error.message) message = String(parsed.error.message);
      }
    } catch {
      // keep raw message when JSON snippet is incomplete
    }
  }

  if (!statusCode && record.cause && typeof record.cause === 'object') {
    const causeDetails = extractErrorDetails(record.cause, fallback);
    statusCode ??= causeDetails.statusCode;
    statusText ??= causeDetails.statusText;
  }

  return { message, statusCode, statusText };
}

function extractErrorMessage(err: unknown, fallback: string): string {
  return extractErrorDetails(err, fallback).message;
}

/**
 * Editable ordered fallback list (primary -> lighter/faster available models).
 * Reorder, add, or remove models here (or set GEMINI_FALLBACK_MODELS="m1,m2") without changing call sites.
 */
const DEFAULT_MODEL_FALLBACK_CHAIN: readonly string[] = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
];

const MODEL_FALLBACK_CHAIN: readonly string[] = process.env.GEMINI_FALLBACK_MODELS
  ? process.env.GEMINI_FALLBACK_MODELS.split(',')
      .map((m) => m.trim())
      .filter(Boolean)
  : DEFAULT_MODEL_FALLBACK_CHAIN;

const PRIMARY_ATTEMPT_TIMEOUT_MS = 10_000;
const FALLBACK_ATTEMPT_TIMEOUT_MS = 15_000;
const HEAVY_ROUTE_TIMEOUT_MS = 22_000;
const FAST_RETRY_THRESHOLD_MS = 2_500;
const BASE_BACKOFF_MS = 450;
const MODEL_COOLDOWN_MS = 90_000; // temporarily bypass an overloaded model for 90s
const DAILY_QUOTA_COOLDOWN_MS = 30 * 60_000; // bypass daily-quota-exhausted models for 30 min

const modelCooldownUntil = new Map<string, number>();

function isDailyQuotaError(err: unknown): boolean {
  const { message, statusCode } = extractErrorDetails(err, '');
  if (statusCode !== 429 && !/\b429\b/.test(message)) return false;
  const upper = message.toUpperCase();
  return (
    upper.includes('PER DAY') ||
    upper.includes('FREE_TIER') ||
    upper.includes('DAILY') ||
    upper.includes('LIMIT: 20') ||
    upper.includes('RETRY IN ')
  );
}

/**
 * Returns true ONLY for capacity, rate-limit, overload, or transient availability errors.
 * Auth failures, invalid arguments, missing models, and safety blocks return false so they fail immediately.
 */
function isCapacityOrAvailabilityError(err: unknown): boolean {
  if (err instanceof Error && (err.name === 'AbortError' || err instanceof SyntaxError)) {
    return true;
  }

  const { message, statusCode, statusText } = extractErrorDetails(err, '');
  const upperMsg = message.toUpperCase();
  const upperStatus = (statusText || '').toUpperCase();

  // Retry/fallback if upstream gateway or model returned an HTML page or non-JSON response
  if (
    upperMsg.includes('<!DOCTYPE') ||
    upperMsg.includes('<HTML') ||
    upperMsg.includes('UNEXPECTED TOKEN') ||
    upperMsg.includes('NOT VALID JSON')
  ) {
    return true;
  }

  // Fail fast on client/auth/safety errors
  if (statusCode === 400 || statusCode === 401 || statusCode === 403 || statusCode === 404) {
    return false;
  }
  if (
    upperStatus === 'INVALID_ARGUMENT' ||
    upperStatus === 'UNAUTHENTICATED' ||
    upperStatus === 'PERMISSION_DENIED' ||
    upperStatus === 'NOT_FOUND' ||
    upperMsg.includes('API_KEY_INVALID') ||
    upperMsg.includes('PERMISSION_DENIED') ||
    upperMsg.includes('INVALID_ARGUMENT') ||
    upperMsg.includes('SAFETY') ||
    upperMsg.includes('RECITATION') ||
    upperMsg.includes('PROHIBITED_CONTENT')
  ) {
    return false;
  }

  // Match HTTP status codes and gRPC codes for rate-limit / capacity / overload
  if (statusCode === 429 || statusCode === 502 || statusCode === 503 || statusCode === 504) {
    return true;
  }
  if (
    upperStatus === 'RESOURCE_EXHAUSTED' ||
    upperStatus === 'UNAVAILABLE' ||
    upperStatus === 'DEADLINE_EXCEEDED' ||
    upperStatus === 'ABORTED'
  ) {
    return true;
  }

  // Fallback string checks for wrapped SDK/network/timeout errors
  return (
    /\b(429|502|503|504)\b/.test(message) ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('UNAVAILABLE') ||
    upperMsg.includes('HIGH DEMAND') ||
    upperMsg.includes('OVERLOADED') ||
    upperMsg.includes('CAPACITY') ||
    upperMsg.includes('RATE LIMIT') ||
    upperMsg.includes('TOO MANY REQUESTS') ||
    upperMsg.includes('TEMPORARILY UNAVAILABLE') ||
    upperMsg.includes('FETCH FAILED') ||
    upperMsg.includes('ECONNRESET') ||
    upperMsg.includes('ETIMEDOUT') ||
    upperMsg.includes('TIMEOUT') ||
    upperMsg.includes('TIMED OUT') ||
    upperMsg.includes('ABORT')
  );
}

/**
 * Ensures config stays compatible across every model in MODEL_FALLBACK_CHAIN.
 */
function normalizeConfigForModel(
  model: string,
  config: Record<string, unknown>
): Record<string, unknown> {
  const normalized: Record<string, unknown> = { ...config };

  if (model === 'gemini-3.1-flash-lite') {
    delete normalized.thinkingConfig;
  } else if (
    (model === 'gemini-4-argon' || model === 'gemini-4-carbon') &&
    normalized.thinkingConfig &&
    typeof normalized.thinkingConfig === 'object'
  ) {
    const tc = { ...(normalized.thinkingConfig as Record<string, unknown>) };
    if (tc.thinkingLevel === ThinkingLevel.XHIGH) {
      tc.thinkingLevel = ThinkingLevel.HIGH;
    }
    normalized.thinkingConfig = tc;
  }

  return normalized;
}

export interface FallbackGenerationResult {
  response: GenerateContentResponse;
  modelUsed: string;
  fallbackOccurred: boolean;
  attempts: number;
  trace: string[];
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string | { parts: Array<Record<string, unknown>> };
    config: Record<string, unknown>;
    models?: readonly string[];
    attemptTimeoutMs?: number;
    validateJson?: (parsed: Record<string, unknown>) => void;
  },
  onTrace?: (trace: string[]) => void
): Promise<FallbackGenerationResult> {
  const baseChain = params.models && params.models.length > 0 ? params.models : MODEL_FALLBACK_CHAIN;
  const primaryModel = baseChain[0];
  const now = Date.now();

  // Skip models currently in cooldown; if every model is cooled down, clear cooldowns and try the full chain
  const healthyModels = baseChain.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  const chain = healthyModels.length > 0 ? healthyModels : baseChain;
  if (healthyModels.length === 0) {
    modelCooldownUntil.clear();
  } else if (chain[0] !== primaryModel) {
    console.info(
      `[Gemini Cooldown] "${primaryModel}" is in cooldown; routing directly to "${chain[0]}".`
    );
  }

  let lastError: unknown;
  let totalAttempts = 0;
  const trace: string[] = [];

  for (let modelIndex = 0; modelIndex < chain.length; modelIndex++) {
    const model = chain[modelIndex];
    const isLastModel = modelIndex === chain.length - 1;
    // Give the final available model up to 3 retries (4 total attempts); earlier models do at most 1 fast retry
    const maxRetries = isLastModel ? 3 : 1;
    const timeoutMs =
      params.attemptTimeoutMs ??
      (model === primaryModel && !isLastModel
        ? PRIMARY_ATTEMPT_TIMEOUT_MS
        : FALLBACK_ATTEMPT_TIMEOUT_MS);

    for (let retry = 0; retry <= maxRetries; retry++) {
      totalAttempts++;
      const attemptStart = Date.now();
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;

      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error(`Model "${model}" timed out after ${timeoutMs}ms`);
          timeoutErr.name = 'AbortError';
          controller.abort(timeoutErr);
          reject(timeoutErr);
        }, timeoutMs);
      });

      try {
        const generatePromise = ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            ...normalizeConfigForModel(model, params.config),
            abortSignal: controller.signal,
          },
        });
        // Prevent unhandled rejection if timeout wins the race first
        generatePromise.catch(() => {});

        const response = await Promise.race([generatePromise, timeoutPromise]);

        // Validate structured JSON inside the fallback loop so HTML, malformed, or incomplete responses retry/step down
        if (params.config.responseMimeType === 'application/json') {
          const rawText = (response.text ?? '').trim();
          if (!rawText || rawText.startsWith('<')) {
            throw new SyntaxError('Model returned empty or HTML output instead of JSON.');
          }
          const parsedJson = safeParseModelJson<Record<string, unknown>>(rawText);
          if (params.validateJson) {
            params.validateJson(parsedJson);
          }
        }

        // Recovering model leaves cooldown immediately
        modelCooldownUntil.delete(model);
        const elapsedMs = Date.now() - attemptStart;
        trace.push(`${model}:ok(${elapsedMs}ms)`);
        onTrace?.(trace);

        const fallbackOccurred = model !== primaryModel;
        if (fallbackOccurred) {
          console.warn(
            `[Gemini Fallback] Request answered by "${model}" after ${totalAttempts} attempt(s) (stepped down from "${primaryModel}"). Trace: ${trace.join(' -> ')}`
          );
        } else if (retry > 0) {
          console.info(
            `[Gemini Retry] Request answered by primary "${model}" on retry #${retry}. Trace: ${trace.join(' -> ')}`
          );
        }

        return {
          response,
          modelUsed: model,
          fallbackOccurred,
          attempts: totalAttempts,
          trace,
        };
      } catch (err: unknown) {
        lastError = err;
        const elapsedMs = Date.now() - attemptStart;
        const { statusCode } = extractErrorDetails(err, 'error');
        const errTag = statusCode ?? (err instanceof Error ? err.name : 'err');
        trace.push(`${model}:err(${errTag},${elapsedMs}ms)`);
        onTrace?.(trace);

        // Non-capacity errors (auth, bad request, safety block) fail immediately
        if (!isCapacityOrAvailabilityError(err)) {
          throw err;
        }

        const nextModel = chain[modelIndex + 1];
        const hitDailyQuota = isDailyQuotaError(err);
        const shouldFastStepDown =
          !isLastModel && (hitDailyQuota || elapsedMs >= FAST_RETRY_THRESHOLD_MS);

        if (!shouldFastStepDown && retry < maxRetries) {
          const jitterMs = Math.floor(Math.random() * 200);
          const delayMs = BASE_BACKOFF_MS * Math.pow(2, retry) + jitterMs;
          console.warn(
            `[Gemini Capacity] "${model}" unavailable after ${elapsedMs}ms (${extractErrorMessage(err, 'capacity error')}). Retrying in ${delayMs}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }

        // Mark overloaded or daily-quota-exhausted model in cooldown and step down immediately
        if (nextModel) {
          const cooldownMs = hitDailyQuota ? DAILY_QUOTA_COOLDOWN_MS : MODEL_COOLDOWN_MS;
          modelCooldownUntil.set(model, Date.now() + cooldownMs);
          console.warn(
            `[Gemini Step-Down] "${model}" unavailable (${extractErrorMessage(err, 'high demand')}). Cooling down for ${Math.round(cooldownMs / 1000)}s and stepping down to "${nextModel}".`
          );
          break;
        }
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }

  throw lastError;
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string | { parts: Array<Record<string, unknown>> };
    config: Record<string, unknown>;
    attemptTimeoutMs?: number;
    validateJson?: (parsed: Record<string, unknown>) => void;
  },
  options?: { res?: { setHeader: (k: string, v: string) => void }; route?: string }
): Promise<GenerateContentResponse> {
  let latestTrace: string[] = [];
  try {
    const result = await generateWithFallback(ai, params, (trace) => {
      latestTrace = trace;
    });
    if (options?.res) {
      options.res.setHeader('X-LearnFast-Model', result.modelUsed);
      options.res.setHeader('X-LearnFast-Fallback', String(result.fallbackOccurred));
      options.res.setHeader('X-LearnFast-Trace', result.trace.join(' -> '));
    }
    if (options?.route) {
      console.info(
        `[LearnFast] ${options.route} -> ${result.modelUsed}${result.fallbackOccurred ? ' (fallback)' : ''} [${result.trace.join(' -> ')}]`
      );
    }
    return result.response;
  } catch (err: unknown) {
    if (options?.res && latestTrace.length > 0) {
      options.res.setHeader('X-LearnFast-Trace', latestTrace.join(' -> '));
    }
    if (options?.route) {
      console.error(
        `[LearnFast] ${options.route} FAILED [${latestTrace.join(' -> ')}]: ${extractErrorMessage(err, 'unknown error')}`
      );
    }
    throw err;
  }
}

function sendAiErrorResponse(
  res: express.Response,
  err: unknown,
  fallbackMessage: string
) {
  if (isDailyQuotaError(err)) {
    return res.status(429).json({
      error:
        'Daily free-tier AI quota reached across available models. Please wait or switch to a billing-enabled API key in Settings > Secrets.',
    });
  }
  if (isCapacityOrAvailabilityError(err)) {
    return res.status(503).json({
      error:
        'All available AI models are temporarily busy right now. Please wait a few seconds and try again.',
    });
  }
  const { message, statusCode } = extractErrorDetails(err, fallbackMessage);
  const httpStatus =
    statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 500;
  return res.status(httpStatus).json({ error: message || fallbackMessage });
}

function extractJsonBounds(raw: string): string {
  const objStart = raw.indexOf('{');
  const arrStart = raw.indexOf('[');
  let start = -1;
  let openChar = '{';
  let closeChar = '}';

  if (objStart >= 0 && (arrStart < 0 || objStart < arrStart)) {
    start = objStart;
    openChar = '{';
    closeChar = '}';
  } else if (arrStart >= 0) {
    start = arrStart;
    openChar = '[';
    closeChar = ']';
  }

  if (start < 0) return raw;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return raw.slice(start, i + 1);
      }
    }
  }

  return raw.slice(start);
}

function safeParseModelJson<T = Record<string, unknown>>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed || trimmed.startsWith('<')) {
    throw new SyntaxError('Empty or HTML output received instead of JSON.');
  }

  // Strip markdown code fences anywhere around the JSON block
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const unfenced = (fenceMatch ? fenceMatch[1] : trimmed)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const extracted = extractJsonBounds(unfenced);
    return JSON.parse(extracted) as T;
  }
}

interface NormalizedQuizItem {
  id: string;
  type: 'multiple-choice' | 'true-false' | 'fill-blank' | 'short-answer';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  misconceptionNote: string;
  workedExample: string;
  hint: string;
}

interface NormalizedFlashcardItem {
  id: string;
  front: string;
  back: string;
  example?: string;
  bilingualTerm?: string;
}

function normalizeQuizItems(
  rawList: unknown,
  idPrefix: string,
  language: string
): NormalizedQuizItem[] {
  if (!Array.isArray(rawList)) return [];
  const results: NormalizedQuizItem[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const question = String(rec.question ?? '').trim();
    let correctAnswer = String(rec.correctAnswer ?? '').trim();
    if (!question || !correctAnswer) continue;

    const rawType = String(rec.type ?? 'multiple-choice').trim().toLowerCase();
    let type: NormalizedQuizItem['type'] =
      rawType === 'true-false' || rawType === 'fill-blank' || rawType === 'short-answer'
        ? rawType
        : 'multiple-choice';

    let options = Array.isArray(rec.options)
      ? rec.options.map((o) => String(o ?? '').trim()).filter(Boolean)
      : [];

    if (type === 'true-false' && options.length < 2) {
      options = language === 'ka' ? ['მართალია', 'მცდარია'] : ['True', 'False'];
    }

    if (type === 'multiple-choice' && options.length < 2) {
      type = 'short-answer';
      options = [];
    }

    // Resolve letter/index references like "A", "B", "Option A", "1" into exact option string
    if (options.length > 0) {
      const exactMatch = options.find(
        (o) => o.toLowerCase() === correctAnswer.toLowerCase()
      );
      if (exactMatch) {
        correctAnswer = exactMatch;
      } else {
        const letterMatch = correctAnswer.match(/^(?:option\s*)?([A-Da-d])(?:[.)])?$/);
        if (letterMatch) {
          const idx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
          if (idx >= 0 && idx < options.length) {
            correctAnswer = options[idx];
          }
        } else {
          const numMatch = correctAnswer.match(/^([1-4])$/);
          if (numMatch) {
            const idx = Number(numMatch[1]) - 1;
            if (idx >= 0 && idx < options.length) {
              correctAnswer = options[idx];
            }
          } else if (type === 'multiple-choice' && options.length >= 2) {
            // Ensure correctAnswer exists among options if model phrased it slightly differently
            const partialMatch = options.find(
              (o) =>
                o.toLowerCase().includes(correctAnswer.toLowerCase()) ||
                correctAnswer.toLowerCase().includes(o.toLowerCase())
            );
            if (partialMatch) {
              correctAnswer = partialMatch;
            } else {
              options = [correctAnswer, ...options.slice(0, 3)];
            }
          }
        }
      }
    }

    const explanation =
      String(rec.explanation ?? '').trim() ||
      String(rec.misconceptionNote ?? '').trim() ||
      correctAnswer;

    results.push({
      id: String(rec.id ?? '').trim() || `${idPrefix}-q-${i + 1}`,
      type,
      question,
      options,
      correctAnswer,
      explanation,
      misconceptionNote: String(rec.misconceptionNote ?? '').trim(),
      workedExample: String(rec.workedExample ?? '').trim(),
      hint: String(rec.hint ?? '').trim(),
    });
  }

  return results;
}

function normalizeFlashcardItems(
  rawList: unknown,
  idPrefix: string
): NormalizedFlashcardItem[] {
  if (!Array.isArray(rawList)) return [];
  const results: NormalizedFlashcardItem[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const front = String(rec.front ?? '').trim();
    const back = String(rec.back ?? '').trim();
    if (!front || !back) continue;

    const example = String(rec.example ?? '').trim();
    const bilingualTerm = String(rec.bilingualTerm ?? '').trim();

    results.push({
      id: String(rec.id ?? '').trim() || `${idPrefix}-fc-${i + 1}`,
      front,
      back,
      ...(example ? { example } : {}),
      ...(bilingualTerm ? { bilingualTerm } : {}),
    });
  }

  return results;
}

function languageDirective(lang: string): string {
  if (lang === 'ka') {
    return 'Respond strictly in natural, idiomatic Georgian (ქართული). Where helpful, keep common technical terms in parentheses in English, e.g. ცვლადი (variable), ფუნქცია (function).';
  }
  return 'Respond strictly in clear, natural English.';
}

function depthDirective(depth: string): string {
  switch (depth) {
    case 'very-simple':
      return 'Depth: Very Simple (ძალიან მარტივი). Explain as if to a 10-year-old using everyday comparisons, short sentences, and almost no jargon.';
    case 'beginner':
      return 'Depth: Beginner (დამწყები). Use clear, friendly language. Introduce necessary terms gently and define them clearly.';
    case 'intermediate':
      return 'Depth: Intermediate (საშუალო). Include meaningful mechanics, practical examples, relationships between concepts, and common mistakes.';
    case 'advanced':
      return 'Depth: Advanced (მაღალი). Provide technical depth, precise terminology, edge cases, assumptions, trade-offs, and relevant theory/architecture.';
    default:
      return 'Depth: Beginner (დამწყები). Clear and accessible.';
  }
}

const DIAGRAM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    subtitle: { type: Type.STRING },
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING, description: 'Short node title (max 24 chars)' },
          sublabel: { type: Type.STRING, description: 'Short formula or key cue (max 26 chars)' },
          detail: { type: Type.STRING, description: 'Clear 1-2 sentence explanation when node is clicked' },
          x: { type: Type.INTEGER, description: 'X coordinate between 85 and 630 on a 720x320 canvas' },
          y: { type: Type.INTEGER, description: 'Y coordinate between 75 and 245 on a 720x320 canvas' },
          tone: { type: Type.STRING, description: 'One of: primary, neutral, accent, warning' },
        },
        required: ['id', 'label', 'sublabel', 'detail', 'x', 'y', 'tone'],
      },
    },
    edges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          from: { type: Type.STRING },
          to: { type: Type.STRING },
          label: { type: Type.STRING },
        },
        required: ['from', 'to'],
      },
    },
  },
  required: ['title', 'subtitle', 'nodes', 'edges'],
};

const TIER_CONTENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    objective: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 bite-sized step-by-step explanation bullets',
    },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          codeOrFormula: { type: Type.STRING },
        },
        required: ['title', 'content'],
      },
    },
    commonMistake: { type: Type.STRING },
    activeCheck: {
      type: Type.OBJECT,
      properties: {
        prompt: { type: Type.STRING },
        hint: { type: Type.STRING },
        sampleAnswer: { type: Type.STRING },
      },
      required: ['prompt', 'hint', 'sampleAnswer'],
    },
    nextStepSuggestion: { type: Type.STRING },
    diagram: DIAGRAM_SCHEMA,
  },
  required: [
    'objective',
    'steps',
    'examples',
    'commonMistake',
    'activeCheck',
    'nextStepSuggestion',
    'diagram',
  ],
};

const QUIZ_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    type: {
      type: Type.STRING,
      description: 'One of: multiple-choice, true-false, fill-blank, short-answer',
    },
    question: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4 options for multiple-choice, 2 options for true-false, empty for fill-blank/short-answer',
    },
    correctAnswer: { type: Type.STRING },
    explanation: { type: Type.STRING },
    misconceptionNote: { type: Type.STRING },
    workedExample: { type: Type.STRING },
    hint: { type: Type.STRING },
  },
  required: [
    'id',
    'type',
    'question',
    'correctAnswer',
    'explanation',
    'misconceptionNote',
    'hint',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/plugin', (_req, res) => {
    let manifest = {};
    let openAiManifest = {};
    try {
      manifest = JSON.parse(LEARNFAST_PLUGIN_JSON);
    } catch {
      manifest = {};
    }
    try {
      openAiManifest = JSON.parse(LEARNFAST_OPENAI_PLUGIN_JSON);
    } catch {
      openAiManifest = {};
    }
    res.json({
      manifest,
      openAiManifest,
      skillMarkdown: LEARNFAST_SKILL_MD,
    });
  });

  // Step 2 (Case A): Generate 3-4 tailored clarifying questions for a general topic
  app.post('/api/learnfast/intake-questions', async (req, res) => {
    try {
      const { topic, language = 'en' } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please provide a topic first.' });
      }

      const ai = getGenAI();
      const prompt = `A learner wants to study: "${topic.trim()}".
${languageDirective(language)}

Generate 3 to 4 quick, conversational, highly tailored clarifying questions (Rule #2: Onboarding without friction) to gauge their current knowledge level and specific goals for "${topic.trim()}".
For example, for "Chess":
1. "Do you already know how all the chess pieces move?"
2. "Have you played full games before?"
3. "What is your main goal right now?" (options like Casual play, Openings, Tactics, Endgame)
4. "How fast or deep would you like explanations to be?"

Requirements:
- Return 3 or 4 questions specific to "${topic.trim()}".
- Make at least 3 questions crisp 'single-choice' with 3–4 short, natural clickable options so the learner can answer in seconds.
- Optionally include 1 'short-answer' question or keep all 'single-choice' with clear options.
- Keep every question and option friendly, concise, and domain-relevant.`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                normalizedTopic: { type: Type.STRING },
                introNote: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      question: { type: Type.STRING },
                      type: {
                        type: Type.STRING,
                        description: 'One of: single-choice, short-answer',
                      },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      placeholder: { type: Type.STRING },
                    },
                    required: ['id', 'question', 'type', 'options'],
                  },
                },
              },
              required: ['normalizedTopic', 'introNote', 'questions'],
            },
          },
        },
        { res, route: '/api/learnfast/intake-questions' }
      );

      const parsed = safeParseModelJson(response.text);
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to prepare clarifying questions.');
    }
  });

  app.post('/api/learnfast/roadmap', async (req, res) => {
    try {
      const {
        topic,
        goal = '',
        depth = 'beginner',
        language = 'en',
        intakeAnswers = [],
      } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please provide a topic to learn.' });
      }

      const answersBlock =
        Array.isArray(intakeAnswers) && intakeAnswers.length > 0
          ? `\nLearner's intake answers:\n${intakeAnswers
              .map(
                (a: { question?: string; answer?: string }) =>
                  `- ${String(a.question || 'Question')}: ${String(a.answer || '')}`
              )
              .join('\n')}`
          : '';

      const ai = getGenAI();
      const prompt = `Create a personalized bite-sized learning roadmap for the topic: "${topic.trim()}".
Goal: "${goal ? String(goal).trim() : 'Clear conceptual and practical mastery'}".${answersBlock}
Default requested depth if not overridden by intake answers: ${depth}.
${languageDirective(language)}
${depthDirective(depth)}

Requirements:
- If intake answers indicate the learner is brand new, set recommendedDepth to "very-simple" or "beginner"; if experienced, set "intermediate" or "advanced"; otherwise match "${depth}".
- Calibrate Lesson 1's tierContent strictly to that recommendedDepth.
- Generate 4 progressive bite-sized lessons ordered from foundational to advanced, tailored to the learner's answers and goals.
- For Lesson 1 ONLY, include complete tierContent, 4 varied quiz questions (multiple-choice, true-false, fill-blank), and 4 focused single-concept flashcards.
- For Lessons 2–4, include title (numbered "02. ...", "03. ...", "04. ..."), objectiveSummary, durationMinutes, prerequisites, and outcome.
- For the interactive diagram in Lesson 1, create 4 well-spaced nodes across x in [100..660] and y in [90..260] (never overlapping; spread clearly) and 3–4 directed edges.`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          attemptTimeoutMs: HEAVY_ROUTE_TIMEOUT_MS,
          validateJson: (parsed) => {
            const lessons = parsed.lessons;
            if (!Array.isArray(lessons) || lessons.length === 0) {
              throw new SyntaxError('Roadmap JSON missing non-empty lessons array.');
            }
          },
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicTitle: { type: Type.STRING },
                inferredGoal: { type: Type.STRING },
                recommendedDepth: {
                  type: Type.STRING,
                  description: 'One of: very-simple, beginner, intermediate, advanced',
                },
                lessons: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      index: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      objectiveSummary: { type: Type.STRING },
                      durationMinutes: { type: Type.INTEGER },
                      prerequisites: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      outcome: { type: Type.STRING },
                      tierContent: TIER_CONTENT_SCHEMA,
                      quizzes: {
                        type: Type.ARRAY,
                        items: QUIZ_ITEM_SCHEMA,
                      },
                      flashcards: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            front: { type: Type.STRING },
                            back: { type: Type.STRING },
                            example: { type: Type.STRING },
                            bilingualTerm: { type: Type.STRING },
                          },
                          required: ['id', 'front', 'back'],
                        },
                      },
                    },
                    required: [
                      'id',
                      'index',
                      'title',
                      'objectiveSummary',
                      'durationMinutes',
                      'prerequisites',
                      'outcome',
                    ],
                  },
                },
              },
              required: ['topicTitle', 'inferredGoal', 'recommendedDepth', 'lessons'],
            },
          },
        },
        { res, route: '/api/learnfast/roadmap' }
      );

      const parsed = safeParseModelJson<Record<string, unknown>>(response.text);
      if (Array.isArray(parsed.lessons)) {
        parsed.lessons = parsed.lessons.map((l, idx) => {
          const rec = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
          return {
            ...rec,
            quizzes: normalizeQuizItems(rec.quizzes, `rm-l${idx + 1}`, language),
            flashcards: normalizeFlashcardItems(rec.flashcards, `rm-l${idx + 1}`),
          };
        });
      }
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to build roadmap.');
    }
  });

  // Case B: Build full roadmap + Lesson 1 + Diagram + Quizzes + Flashcards directly from pasted notes or uploaded .txt/.md/.pdf
  app.post('/api/learnfast/from-material', async (req, res) => {
    try {
      const {
        textContent = '',
        fileName = '',
        mimeType = '',
        base64Data = '',
        depth = 'beginner',
        language = 'en',
      } = req.body ?? {};

      const hasText = typeof textContent === 'string' && textContent.trim().length >= 20;
      const hasFile =
        typeof base64Data === 'string' &&
        base64Data.length > 0 &&
        typeof mimeType === 'string' &&
        mimeType.length > 0;

      if (!hasText && !hasFile) {
        return res.status(400).json({
          error: 'Please paste your study notes or attach a readable file (.txt, .md, .pdf).',
        });
      }

      const ai = getGenAI();
      const instructions = `Transform ONLY the provided study material (${fileName ? `file: "${fileName}"` : 'pasted notes'}) into a structured LearnFast learning workspace (Rule #8).
Preserve important facts, formulas, terminology, and qualifications without inventing unstated claims.
${languageDirective(language)}
${depthDirective(depth)}

Requirements:
- Set recommendedDepth to "${depth}".
- Create a concise topicTitle and inferredGoal grounded in the material.
- Generate 4 progressive bite-sized lessons breaking down the material from core ideas to synthesis/application.
- For Lesson 1 ONLY, include complete tierContent (objective, 3-5 clear steps, concrete examples from the material, common mistake, active check, and an interactive visual diagram with 4 well-spaced nodes across x in [100..660], y in [90..260] and connecting edges), 4 varied quiz questions, and 4 focused single-concept flashcards.
- For Lessons 2–4, include title ("02. ...", "03. ...", "04. ..."), objectiveSummary, durationMinutes, prerequisites, and outcome.`;

      const parts: Array<Record<string, unknown>> = [];
      if (hasFile) {
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
      }
      if (hasText) {
        parts.push({
          text: `Study Notes:\n"""\n${String(textContent).slice(0, 18000)}\n"""`,
        });
      }
      parts.push({ text: instructions });

      const response = await generateWithRetry(
        ai,
        {
          contents: { parts },
          attemptTimeoutMs: HEAVY_ROUTE_TIMEOUT_MS,
          validateJson: (parsed) => {
            const lessons = parsed.lessons;
            if (!Array.isArray(lessons) || lessons.length === 0) {
              throw new SyntaxError('Material roadmap JSON missing non-empty lessons array.');
            }
          },
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicTitle: { type: Type.STRING },
                inferredGoal: { type: Type.STRING },
                recommendedDepth: { type: Type.STRING },
                lessons: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      index: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      objectiveSummary: { type: Type.STRING },
                      durationMinutes: { type: Type.INTEGER },
                      prerequisites: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      outcome: { type: Type.STRING },
                      tierContent: TIER_CONTENT_SCHEMA,
                      quizzes: {
                        type: Type.ARRAY,
                        items: QUIZ_ITEM_SCHEMA,
                      },
                      flashcards: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            front: { type: Type.STRING },
                            back: { type: Type.STRING },
                            example: { type: Type.STRING },
                            bilingualTerm: { type: Type.STRING },
                          },
                          required: ['id', 'front', 'back'],
                        },
                      },
                    },
                    required: [
                      'id',
                      'index',
                      'title',
                      'objectiveSummary',
                      'durationMinutes',
                      'prerequisites',
                      'outcome',
                    ],
                  },
                },
              },
              required: ['topicTitle', 'inferredGoal', 'recommendedDepth', 'lessons'],
            },
          },
        },
        { res, route: '/api/learnfast/from-material' }
      );

      const parsed = safeParseModelJson<Record<string, unknown>>(response.text);
      if (Array.isArray(parsed.lessons)) {
        parsed.lessons = parsed.lessons.map((l, idx) => {
          const rec = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
          return {
            ...rec,
            quizzes: normalizeQuizItems(rec.quizzes, `mat-l${idx + 1}`, language),
            flashcards: normalizeFlashcardItems(rec.flashcards, `mat-l${idx + 1}`),
          };
        });
      }
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to transform study material into a workspace.');
    }
  });

  app.post('/api/learnfast/lesson-depth', async (req, res) => {
    try {
      const {
        topic,
        lessonTitle,
        objectiveSummary,
        depth = 'beginner',
        language = 'en',
        includePractice = false,
      } = req.body ?? {};

      if (!lessonTitle) {
        return res.status(400).json({ error: 'Lesson title is required.' });
      }

      const ai = getGenAI();
      const prompt = `Teach the focused lesson "${lessonTitle}" within topic "${topic || lessonTitle}".
Objective summary: "${objectiveSummary || ''}".
${languageDirective(language)}
${depthDirective(depth)}

Requirements:
- Keep the explanation strictly calibrated to the requested depth level.
- Include an interactive visual concept diagram with 4 well-spaced nodes across x in [85..620], y in [75..240] and connecting edges.
- Provide concrete examples, a realistic common mistake, and a think-first active check question.
${includePractice ? '- Also generate 3 varied quiz questions (multiple-choice, true-false, fill-blank) and 3 focused single-concept flashcards matching this lesson and language.' : ''}`;

      const schemaProps: Record<string, unknown> = {
        tierContent: TIER_CONTENT_SCHEMA,
      };
      const requiredFields = ['tierContent'];

      if (includePractice) {
        schemaProps.quizzes = {
          type: Type.ARRAY,
          items: QUIZ_ITEM_SCHEMA,
        };
        schemaProps.flashcards = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              front: { type: Type.STRING },
              back: { type: Type.STRING },
              example: { type: Type.STRING },
              bilingualTerm: { type: Type.STRING },
            },
            required: ['id', 'front', 'back'],
          },
        };
        requiredFields.push('quizzes', 'flashcards');
      }

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          validateJson: (parsed) => {
            const tier = parsed.tierContent as Record<string, unknown> | undefined;
            if (!tier || typeof tier.objective !== 'string' || !tier.objective.trim()) {
              throw new SyntaxError('Lesson depth response missing valid tierContent.');
            }
            if (includePractice) {
              const qList = normalizeQuizItems(parsed.quizzes, 'ld', language);
              const fList = normalizeFlashcardItems(parsed.flashcards, 'ld');
              if (qList.length === 0 || fList.length === 0) {
                throw new SyntaxError('Lesson depth response returned empty quiz or flashcards.');
              }
            }
          },
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: schemaProps,
              required: requiredFields,
            },
          },
        },
        { res, route: '/api/learnfast/lesson-depth' }
      );

      const parsed = safeParseModelJson<Record<string, unknown>>(response.text);
      if (includePractice) {
        parsed.quizzes = normalizeQuizItems(parsed.quizzes, `ld-${Date.now()}`, language);
        parsed.flashcards = normalizeFlashcardItems(parsed.flashcards, `ld-${Date.now()}`);
      }
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to adapt lesson depth.');
    }
  });

  // Dedicated reliable generator for Quizzes & Flashcards (on-demand or retry)
  app.post('/api/learnfast/practice', async (req, res) => {
    try {
      const {
        topic,
        lessonTitle,
        objectiveSummary = '',
        depth = 'beginner',
        language = 'en',
        mode = 'both',
      } = req.body ?? {};

      if (!lessonTitle && !topic) {
        return res.status(400).json({ error: 'Lesson or topic context is required.' });
      }

      const needQuiz = mode === 'quiz' || mode === 'both';
      const needFlashcards = mode === 'flashcards' || mode === 'both';
      const ai = getGenAI();

      const prompt = `Generate focused practice material for "${lessonTitle || topic}" (subject: "${topic || lessonTitle}").
Objective: "${objectiveSummary}".
${languageDirective(language)}
${depthDirective(depth)}

Requirements:
${needQuiz ? '- Generate 4 varied quiz questions (mix of multiple-choice with 4 options, true-false with 2 options, and fill-blank) with clear correctAnswer, explanation, misconceptionNote, and hint.' : ''}
${needFlashcards ? '- Generate 4 crisp single-concept flashcards with clear front, back, and helpful example.' : ''}
- Every field must be non-empty and written strictly in the requested language.`;

      const properties: Record<string, unknown> = {};
      const required: string[] = [];

      if (needQuiz) {
        properties.quizzes = {
          type: Type.ARRAY,
          items: QUIZ_ITEM_SCHEMA,
        };
        required.push('quizzes');
      }
      if (needFlashcards) {
        properties.flashcards = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              front: { type: Type.STRING },
              back: { type: Type.STRING },
              example: { type: Type.STRING },
              bilingualTerm: { type: Type.STRING },
            },
            required: ['id', 'front', 'back'],
          },
        };
        required.push('flashcards');
      }

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          validateJson: (parsed) => {
            if (needQuiz) {
              const qs = normalizeQuizItems(parsed.quizzes, 'prac', language);
              if (qs.length === 0) {
                throw new SyntaxError('Generated quiz array was empty or malformed.');
              }
            }
            if (needFlashcards) {
              const fcs = normalizeFlashcardItems(parsed.flashcards, 'prac');
              if (fcs.length === 0) {
                throw new SyntaxError('Generated flashcards array was empty or malformed.');
              }
            }
          },
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties,
              required,
            },
          },
        },
        { res, route: '/api/learnfast/practice' }
      );

      const parsed = safeParseModelJson<Record<string, unknown>>(response.text);
      const stamp = Date.now();
      return res.json({
        quizzes: needQuiz ? normalizeQuizItems(parsed.quizzes, `pr-${stamp}`, language) : undefined,
        flashcards: needFlashcards ? normalizeFlashcardItems(parsed.flashcards, `pr-${stamp}`) : undefined,
      });
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to generate practice items.');
    }
  });

  app.post('/api/learnfast/analyze-notes', async (req, res) => {
    try {
      const { notesText, language = 'en', depth = 'beginner' } = req.body ?? {};
      if (!notesText || typeof notesText !== 'string' || notesText.trim().length < 20) {
        return res
          .status(400)
          .json({ error: 'Please paste or upload at least a short paragraph of study material.' });
      }

      const ai = getGenAI();
      const prompt = `Analyze ONLY the provided study material below. Preserve its facts, formulas, terminology, and qualifications without inventing unstated claims.
${languageDirective(language)}
${depthDirective(depth)}

Produce:
1. A concise summary grounded strictly in the text.
2. 4-6 key concepts with definitions and a brief note distinguishing source content from helpful clarification.
3. A structured mini-lesson (title, objective, 3-4 steps).
4. 4 focused single-concept flashcards (front & back + optional example and bilingual term).
5. 3 practice quiz questions (mix of multiple-choice and true-false or fill-blank) with full explanation and misconception notes.

Study Material:
"""
${notesText.slice(0, 12000)}
"""`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                keyConcepts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                      sourceNote: { type: Type.STRING },
                    },
                    required: ['term', 'definition', 'sourceNote'],
                  },
                },
                lessonTitle: { type: Type.STRING },
                lessonObjective: { type: Type.STRING },
                lessonSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                flashcards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      example: { type: Type.STRING },
                      bilingualTerm: { type: Type.STRING },
                    },
                    required: ['front', 'back'],
                  },
                },
                quiz: {
                  type: Type.ARRAY,
                  items: QUIZ_ITEM_SCHEMA,
                },
              },
              required: [
                'summary',
                'keyConcepts',
                'lessonTitle',
                'lessonObjective',
                'lessonSteps',
                'flashcards',
                'quiz',
              ],
            },
          },
        },
        { res, route: '/api/learnfast/analyze-notes' }
      );

      const parsed = safeParseModelJson(response.text);
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to analyze study notes.');
    }
  });

  app.post('/api/learnfast/grade', async (req, res) => {
    try {
      const {
        question,
        expectedAnswer,
        userAnswer,
        lessonContext = '',
        language = 'en',
      } = req.body ?? {};

      if (!question || !userAnswer || !String(userAnswer).trim()) {
        return res.status(400).json({ error: 'Please enter an answer before grading.' });
      }

      const ai = getGenAI();
      const prompt = `Grade this learner response according to LearnFast Rule #6.
${languageDirective(language)}

Context: ${lessonContext}
Question: ${question}
Expected answer / reference: ${expectedAnswer || 'Evaluate conceptual accuracy'}
Learner's attempt: ${userAnswer}

Rules:
- verdict must be strictly one of: "correct", "partial", "incorrect".
- Do not mark a reasonable alternative phrasing wrong merely because wording differs.
- Explain clearly why the right answer works, pinpoint the exact misconception or missing step if any, show a brief worked example, and offer one targeted follow-up question or hint.`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: { type: Type.STRING, description: 'correct, partial, or incorrect' },
                whyItWorks: { type: Type.STRING },
                misconception: { type: Type.STRING },
                workedExample: { type: Type.STRING },
                followUpQuestion: { type: Type.STRING },
              },
              required: [
                'verdict',
                'whyItWorks',
                'misconception',
                'workedExample',
                'followUpQuestion',
              ],
            },
          },
        },
        { res, route: '/api/learnfast/grade' }
      );

      const parsed = safeParseModelJson(response.text);
      return res.json(parsed);
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to grade response.');
    }
  });

  app.post('/api/learnfast/daily-challenge', async (req, res) => {
    try {
      const { topic, completedLessons = [], dueTopics = [], language = 'en' } = req.body ?? {};
      const ai = getGenAI();
      const prompt = `Create a focused 5-minute Daily Challenge (Rule #9) connected to the learner's current progress.
${languageDirective(language)}
Current Topic: ${topic || 'Core Reasoning & Problem Solving'}
Completed Lessons: ${Array.isArray(completedLessons) ? completedLessons.join(', ') : ''}
Due for Spaced Repetition Review: ${Array.isArray(dueTopics) ? dueTopics.join(', ') : ''}

Include:
- An encouraging, achievable 5-minute challenge title and a short practical mini-task tailored specifically to "${topic || 'Core Reasoning & Problem Solving'}".
- 3 rapid-fire questions (2 multiple-choice + 1 true-false or fill-blank) prioritizing active recall of this topic.
- A brief spaced-repetition review tip.`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          validateJson: (parsed) => {
            const title = String(parsed.title ?? '').trim();
            const miniTask = String(parsed.miniTask ?? '').trim();
            const qs = normalizeQuizItems(parsed.questions, 'dc', language);
            if (!title || !miniTask || qs.length === 0) {
              throw new SyntaxError('Daily challenge JSON missing title, miniTask, or valid questions.');
            }
          },
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                estimatedMinutes: { type: Type.INTEGER },
                focusTopic: { type: Type.STRING },
                miniTask: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: QUIZ_ITEM_SCHEMA,
                },
                reviewPrompt: { type: Type.STRING },
              },
              required: [
                'title',
                'estimatedMinutes',
                'focusTopic',
                'miniTask',
                'questions',
                'reviewPrompt',
              ],
            },
          },
        },
        { res, route: '/api/learnfast/daily-challenge' }
      );

      const parsed = safeParseModelJson<Record<string, unknown>>(response.text);
      const normalizedQuestions = normalizeQuizItems(
        parsed.questions,
        `dc-${Date.now()}`,
        language
      );
      return res.json({
        title: String(parsed.title ?? '').trim() || `5-Min Challenge: ${topic || 'Review'}`,
        estimatedMinutes: Number(parsed.estimatedMinutes) || 5,
        focusTopic: String(parsed.focusTopic ?? '').trim() || topic || '',
        miniTask: String(parsed.miniTask ?? '').trim(),
        questions: normalizedQuestions,
        reviewPrompt: String(parsed.reviewPrompt ?? '').trim(),
      });
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Failed to generate daily challenge.');
    }
  });

  app.post('/api/learnfast/ask', async (req, res) => {
    try {
      const { question, topic, lessonTitle, depth = 'beginner', language = 'en' } = req.body ?? {};
      if (!question || !String(question).trim()) {
        return res.status(400).json({ error: 'Please type a question for the tutor.' });
      }

      const ai = getGenAI();
      const prompt = `The learner is studying "${lessonTitle || topic || 'this subject'}" and asks:
"${String(question).trim()}"

${languageDirective(language)}
${depthDirective(depth)}

Respond concisely (3–5 clear sentences or short bullets), directly answering the question with one concrete example and ending with one specific next step.`;

      const response = await generateWithRetry(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction: LEARNFAST_SKILL_MD,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        },
        { res, route: '/api/learnfast/ask' }
      );

      return res.json({ answer: (response.text ?? '').trim() });
    } catch (err: unknown) {
      return sendAiErrorResponse(res, err, 'Tutor could not answer right now.');
    }
  });

  // Never let unmatched /api routes or middleware errors fall through to HTML SPA pages
  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      return sendAiErrorResponse(res, err, 'API request failed.');
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LearnFast server listening on http://localhost:${PORT}`);
  });
}

startServer();
