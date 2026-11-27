import { Flashcard, QuizQuestion } from '../types/learnfast';

export class ApiResponseError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.name = 'ApiResponseError';
    this.status = status;
    this.retryable = retryable;
  }
}

function isHtmlPayload(raw: string, contentType: string): boolean {
  const lowerType = contentType.toLowerCase();
  if (lowerType.includes('text/html') || lowerType.includes('application/xhtml')) {
    return true;
  }
  const trimmed = raw.trim().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.startsWith('<')
  );
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = (fenceMatch ? fenceMatch[1] : trimmed).trim();

  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1));
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function sanitizeQuizQuestions(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const valid: QuizQuestion[] = [];
  for (let i = 0; i < raw.length; i++) {
    const q = raw[i];
    if (!q || typeof q !== 'object') continue;
    const rec = q as Partial<QuizQuestion>;
    const question = typeof rec.question === 'string' ? rec.question.trim() : '';
    const correctAnswer = typeof rec.correctAnswer === 'string' ? rec.correctAnswer.trim() : '';
    if (!question || !correctAnswer) continue;

    const options = Array.isArray(rec.options)
      ? rec.options.map((o) => String(o ?? '').trim()).filter(Boolean)
      : undefined;

    valid.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `q-${i + 1}`,
      type:
        rec.type === 'true-false' ||
        rec.type === 'fill-blank' ||
        rec.type === 'short-answer'
          ? rec.type
          : options && options.length >= 2
          ? 'multiple-choice'
          : 'short-answer',
      question,
      options: options && options.length > 0 ? options : undefined,
      correctAnswer,
      explanation:
        typeof rec.explanation === 'string' && rec.explanation.trim()
          ? rec.explanation.trim()
          : correctAnswer,
      misconceptionNote:
        typeof rec.misconceptionNote === 'string' ? rec.misconceptionNote.trim() : '',
      workedExample:
        typeof rec.workedExample === 'string' ? rec.workedExample.trim() : undefined,
      hint: typeof rec.hint === 'string' ? rec.hint.trim() : '',
    });
  }
  return valid;
}

export function sanitizeFlashcards(raw: unknown): Flashcard[] {
  if (!Array.isArray(raw)) return [];
  const valid: Flashcard[] = [];
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (!c || typeof c !== 'object') continue;
    const rec = c as Partial<Flashcard>;
    const front = typeof rec.front === 'string' ? rec.front.trim() : '';
    const back = typeof rec.back === 'string' ? rec.back.trim() : '';
    if (!front || !back) continue;

    valid.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `fc-${i + 1}`,
      lessonId: rec.lessonId,
      lessonTitle: rec.lessonTitle,
      front,
      back,
      example: typeof rec.example === 'string' && rec.example.trim() ? rec.example.trim() : undefined,
      bilingualTerm:
        typeof rec.bilingualTerm === 'string' && rec.bilingualTerm.trim()
          ? rec.bilingualTerm.trim()
          : undefined,
      intervalDays: typeof rec.intervalDays === 'number' ? rec.intervalDays : 1,
      dueAt: typeof rec.dueAt === 'string' && rec.dueAt ? rec.dueAt : new Date().toISOString(),
      lastReviewedAt: rec.lastReviewedAt,
      difficulty: rec.difficulty,
    });
  }
  return valid;
}

export async function fetchJson<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: { fallbackError?: string; maxTransientRetries?: number; timeoutMs?: number }
): Promise<T> {
  const fallbackError = options?.fallbackError || 'Request failed. Please try again.';
  const maxRetries = options?.maxTransientRetries ?? 1;
  const timeoutMs = options?.timeoutMs ?? 45_000;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    if (init?.signal) {
      if (init.signal.aborted) {
        window.clearTimeout(timer);
        throw new ApiResponseError('Request aborted', 499, false);
      }
      init.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    let res: Response;
    try {
      res = await fetch(input, { ...init, signal: controller.signal });
    } catch (networkErr: unknown) {
      window.clearTimeout(timer);
      const isAbort = networkErr instanceof Error && networkErr.name === 'AbortError';
      if (attempt < maxRetries && !init?.signal?.aborted) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw new ApiResponseError(
        isAbort
          ? 'The request took too long and timed out. Please try again.'
          : networkErr instanceof Error && networkErr.message
          ? networkErr.message
          : fallbackError,
        0,
        true
      );
    } finally {
      window.clearTimeout(timer);
    }

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();
    const htmlReturned = isHtmlPayload(rawText, contentType);
    const parsed = htmlReturned ? null : safeParseJsonObject(rawText);

    if (!res.ok) {
      const isRetryableStatus = res.status === 429 || res.status >= 500;
      if ((htmlReturned || isRetryableStatus) && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 650));
        continue;
      }

      const apiMessage =
        parsed && typeof parsed.error === 'string' && parsed.error.trim()
          ? parsed.error.trim()
          : htmlReturned
          ? `Server returned a temporary page instead of JSON (HTTP ${res.status}). Please try again.`
          : rawText.trim() && !rawText.trim().startsWith('<')
          ? rawText.trim().slice(0, 200)
          : fallbackError;

      throw new ApiResponseError(apiMessage, res.status, isRetryableStatus || htmlReturned);
    }

    if (htmlReturned || parsed === null) {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 650));
        continue;
      }
      throw new ApiResponseError(
        'Received an unexpected non-JSON response from the server. Please try again.',
        res.status,
        true
      );
    }

    return parsed as T;
  }

  throw new ApiResponseError(fallbackError, 500, true);
}
