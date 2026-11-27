import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { DiagramNode, Language, LessonDiagram, ThemeColorId } from '../types/learnfast';
import { UI_COPY } from '../data/i18n';
import { DEFAULT_THEME_COLOR, getThemePaletteMeta } from '../data/themePalettes';

interface VisualDiagramProps {
  diagram: LessonDiagram;
  language: Language;
  theme: 'light' | 'dark';
  themeColor?: ThemeColorId;
}

const CANVAS_W = 800;
const CANVAS_H = 380;
const NODE_WIDTH = 160;
const NODE_HEIGHT = 72;

function buildSquirclePath(w: number, h: number, radius = 18): string {
  const r = Math.min(radius, w / 2, h / 2);
  const k = r * 0.14;
  return [
    `M ${r},0`,
    `L ${w - r},0`,
    `C ${w - k},0 ${w},${k} ${w},${r}`,
    `L ${w},${h - r}`,
    `C ${w},${h - k} ${w - k},${h} ${w - r},${h}`,
    `L ${r},${h}`,
    `C ${k},${h} 0,${h - k} 0,${h - r}`,
    `L 0,${r}`,
    `C 0,${k} ${k},0 ${r},0`,
    'Z',
  ].join(' ');
}

const NODE_SQUIRCLE_PATH = buildSquirclePath(NODE_WIDTH, NODE_HEIGHT, 20);
const EDGE_LABEL_SQUIRCLE_PATH = buildSquirclePath(96, 18, 7);

/**
 * Guarantees generous horizontal & vertical spacing between diagram nodes
 * and falls back to a clean staggered grid if horizontal crowding remains.
 */
function resolveNodeOverlaps(rawNodes: DiagramNode[]): DiagramNode[] {
  if (rawNodes.length <= 1) return rawNodes;

  const minX = NODE_WIDTH / 2 + 24;
  const maxX = CANVAS_W - NODE_WIDTH / 2 - 24;
  const minY = NODE_HEIGHT / 2 + 24;
  const maxY = CANVAS_H - NODE_HEIGHT / 2 - 24;

  const scaleX = CANVAS_W / 720;
  const scaleY = CANVAS_H / 320;

  const positioned = rawNodes.map((n, idx) => ({
    ...n,
    x: Math.max(minX, Math.min(maxX, n.x * scaleX || minX + idx * 160)),
    y: Math.max(minY, Math.min(maxY, n.y * scaleY || CANVAS_H / 2)),
  }));

  const requiredDx = NODE_WIDTH + 44;
  const requiredDy = NODE_HEIGHT + 34;

  for (let iter = 0; iter < 64; iter++) {
    let moved = false;
    for (let i = 0; i < positioned.length; i++) {
      for (let j = i + 1; j < positioned.length; j++) {
        const a = positioned[i];
        const b = positioned[j];

        let dx = b.x - a.x;
        let dy = b.y - a.y;

        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
          dx = 8;
          dy = (i % 2 === 0 ? 1 : -1) * 18;
        }

        const overlapX = requiredDx - Math.abs(dx);
        const overlapY = requiredDy - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapY <= overlapX) {
            const signY = dy >= 0 ? 1 : -1;
            const push = overlapY / 2 + 3;
            a.y -= signY * push;
            b.y += signY * push;
          } else {
            const signX = dx >= 0 ? 1 : -1;
            const push = overlapX / 2 + 3;
            a.x -= signX * push;
            b.x += signX * push;
          }

          a.x = Math.max(minX, Math.min(maxX, a.x));
          a.y = Math.max(minY, Math.min(maxY, a.y));
          b.x = Math.max(minX, Math.min(maxX, b.x));
          b.y = Math.max(minY, Math.min(maxY, b.y));
        }
      }
    }
    if (!moved) break;
  }

  // Verify zero residual overlap; if any pair still collides, arrange into clean staggered wave
  let hasCollision = false;
  for (let i = 0; i < positioned.length; i++) {
    for (let j = i + 1; j < positioned.length; j++) {
      if (
        Math.abs(positioned[j].x - positioned[i].x) < NODE_WIDTH + 20 &&
        Math.abs(positioned[j].y - positioned[i].y) < NODE_HEIGHT + 18
      ) {
        hasCollision = true;
        break;
      }
    }
    if (hasCollision) break;
  }

  if (hasCollision) {
    const count = positioned.length;
    const spanX = maxX - minX;
    return positioned.map((n, idx) => {
      const colFrac = count === 1 ? 0.5 : idx / (count - 1);
      const waveY = idx % 2 === 0 ? CANVAS_H * 0.3 : CANVAS_H * 0.7;
      return {
        ...n,
        x: Math.round(minX + colFrac * spanX),
        y: Math.round(waveY),
      };
    });
  }

  return positioned;
}

function getToneStyles(
  tone: DiagramNode['tone'],
  isActive: boolean,
  isDark: boolean,
  paletteColors: {
    activeFill: string;
    activeStroke: string;
    activeSub: string;
    activeFg: string;
    primaryFill: string;
    primaryStroke: string;
    primaryTitle: string;
    primarySub: string;
  }
) {
  if (isActive) {
    return {
      fill: paletteColors.activeFill,
      stroke: paletteColors.activeStroke,
      titleColor: paletteColors.activeFg,
      subColor: paletteColors.activeSub,
    };
  }
  switch (tone) {
    case 'primary':
      return {
        fill: paletteColors.primaryFill,
        stroke: paletteColors.primaryStroke,
        titleColor: paletteColors.primaryTitle,
        subColor: paletteColors.primarySub,
      };
    case 'accent':
      return {
        fill: isDark ? '#063326' : '#ECFDF5',
        stroke: isDark ? '#34D399' : '#059669',
        titleColor: isDark ? '#D1FAE5' : '#064E3B',
        subColor: isDark ? '#6EE7B7' : '#047857',
      };
    case 'warning':
      return {
        fill: isDark ? '#3B2306' : '#FFFBEB',
        stroke: isDark ? '#FBBF24' : '#D97706',
        titleColor: isDark ? '#FEF3C7' : '#78350F',
        subColor: isDark ? '#FCD34D' : '#B45309',
      };
    default:
      return {
        fill: isDark ? '#0F172A' : '#FFFFFF',
        stroke: isDark ? '#334155' : '#CBD5E1',
        titleColor: isDark ? '#F1F5F9' : '#0F172A',
        subColor: isDark ? '#94A3B8' : '#475569',
      };
  }
}

export const VisualDiagram: React.FC<VisualDiagramProps> = ({
  diagram,
  language,
  theme,
  themeColor = DEFAULT_THEME_COLOR,
}) => {
  const copy = UI_COPY[language];
  const nodes = useMemo(
    () => resolveNodeOverlaps(diagram?.nodes ?? []),
    [diagram?.nodes]
  );
  const edges = diagram?.edges ?? [];
  const isDark = theme === 'dark';
  const paletteMeta = getThemePaletteMeta(themeColor);
  const paletteColors = isDark ? paletteMeta.diagram.dark : paletteMeta.diagram.light;

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    setActiveIndex(0);
    setIsPlaying(false);
  }, [diagram]);

  useEffect(() => {
    if (!isPlaying || nodes.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % nodes.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isPlaying, nodes.length]);

  const activeNode = nodes[activeIndex] ?? nodes[0];

  const handleStep = () => {
    setIsPlaying(false);
    if (nodes.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % nodes.length);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveIndex(0);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[22px] sm:rounded-[24px] overflow-hidden lf-smooth-surface">
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {diagram?.title || copy.diagramTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {diagram?.subtitle || copy.diagramClickHint}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? copy.diagramPause : copy.diagramPlay}</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[12px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>{copy.diagramStep}</span>
          </button>
          {activeIndex > 0 && (
            <button
              type="button"
              onClick={handleReset}
              aria-label={copy.diagramReset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[12px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.diagramReset}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile (< 640px): Crisp Vertical Interactive Flow Stack (Zero Overflow, Readable Text) */}
      <div className="sm:hidden bg-slate-50/70 dark:bg-slate-950/70 p-4 space-y-2">
        {nodes.map((node, index) => {
          const isActive = activeNode?.id === node.id;
          const styles = getToneStyles(node.tone, isActive, isDark, paletteColors);
          const nextNode = nodes[index + 1];
          const connectingEdge = nextNode
            ? edges.find((e) => e.from === node.id && e.to === nextNode.id) ??
              edges.find((e) => e.from === node.id)
            : null;

          return (
            <React.Fragment key={node.id}>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex(index);
                }}
                style={{
                  backgroundColor: styles.fill,
                  borderColor: styles.stroke,
                }}
                className={`w-full text-left px-4 py-3.5 min-h-[56px] rounded-[18px] border-2 transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                  isActive ? 'shadow-md' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div
                    style={{ color: styles.titleColor }}
                    className="text-sm font-semibold leading-snug break-words"
                  >
                    {node.label}
                  </div>
                  {node.sublabel && (
                    <div
                      style={{ color: styles.subColor }}
                      className="text-xs font-mono leading-snug break-words"
                    >
                      {node.sublabel}
                    </div>
                  )}
                </div>
                <span
                  style={{ color: styles.subColor }}
                  className="text-[11px] font-mono font-semibold tabular-nums shrink-0"
                >
                  0{index + 1}
                </span>
              </button>

              {nextNode && (
                <div className="flex items-center justify-center gap-2 py-0.5">
                  <ArrowDown
                    className="w-4 h-4 shrink-0"
                    style={{
                      color: isActive
                        ? paletteColors.activeStroke
                        : isDark
                        ? '#64748B'
                        : '#94A3B8',
                    }}
                  />
                  {connectingEdge?.label && (
                    <span className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      {connectingEdge.label}
                    </span>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Tablet/Desktop (>= 640px): Interactive SVG Stage with Collision-Free Squircle Nodes */}
      <div className="hidden sm:block bg-slate-50/70 dark:bg-slate-950/70 p-4 sm:p-6 overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          className="w-full min-w-[540px] h-auto max-h-[380px] select-none"
          role="img"
          aria-label={diagram?.title || copy.diagramTitle}
        >
          <defs>
            <pattern id="lf-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke={isDark ? '#1E293B' : '#E2E8F0'}
                strokeWidth="0.7"
              />
            </pattern>
            <marker
              id="lf-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
            </marker>
            <marker
              id="lf-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={paletteColors.activeStroke} />
            </marker>
          </defs>

          <path d={buildSquirclePath(CANVAS_W, CANVAS_H, 22)} fill="url(#lf-grid)" />

          {/* Edges */}
          {edges.map((edge, idx) => {
            const fromNode = nodes.find((n) => n.id === edge.from);
            const toNode = nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const dx = toNode.x - fromNode.x;
            const dy = toNode.y - fromNode.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;

            const halfW = NODE_WIDTH / 2 + 5;
            const halfH = NODE_HEIGHT / 2 + 5;
            const tFrom = Math.min(
              ux !== 0 ? halfW / Math.abs(ux) : Infinity,
              uy !== 0 ? halfH / Math.abs(uy) : Infinity
            );
            const tTo = Math.min(
              ux !== 0 ? (halfW + 4) / Math.abs(ux) : Infinity,
              uy !== 0 ? (halfH + 4) / Math.abs(uy) : Infinity
            );

            const x1 = fromNode.x + ux * tFrom;
            const y1 = fromNode.y + uy * tFrom;
            const x2 = toNode.x - ux * tTo;
            const y2 = toNode.y - uy * tTo;

            const isEdgeActive =
              activeNode && (activeNode.id === fromNode.id || activeNode.id === toNode.id);

            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            const labelOverlapsNode = nodes.some(
              (n) =>
                Math.abs(midX - n.x) < NODE_WIDTH / 2 + 30 &&
                Math.abs(midY - n.y) < NODE_HEIGHT / 2 + 16
            );

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isEdgeActive
                      ? paletteColors.activeStroke
                      : isDark
                      ? '#475569'
                      : '#94A3B8'
                  }
                  strokeWidth={isEdgeActive ? 2.2 : 1.5}
                  strokeDasharray={isEdgeActive ? 'none' : '4 3'}
                  markerEnd={isEdgeActive ? 'url(#lf-arrow-active)' : 'url(#lf-arrow)'}
                />
                {edge.label && !labelOverlapsNode && (
                  <g transform={`translate(${midX - 48}, ${midY - 9})`}>
                    <path
                      d={EDGE_LABEL_SQUIRCLE_PATH}
                      fill={isDark ? '#0F172A' : '#FFFFFF'}
                      stroke={isDark ? '#334155' : '#E2E8F0'}
                      strokeWidth="1"
                    />
                    <text
                      x="48"
                      y="9"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="10"
                      fontWeight="500"
                      fill={
                        isEdgeActive
                          ? paletteColors.primarySub
                          : isDark
                          ? '#CBD5E1'
                          : '#475569'
                      }
                    >
                      {edge.label.length > 16 ? `${edge.label.slice(0, 14)}…` : edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Squircle Nodes */}
          {nodes.map((node, index) => {
            const isActive = activeNode?.id === node.id;
            const styles = getToneStyles(node.tone, isActive, isDark, paletteColors);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x - NODE_WIDTH / 2}, ${node.y - NODE_HEIGHT / 2})`}
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex(index);
                }}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={node.label}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsPlaying(false);
                    setActiveIndex(index);
                  }
                }}
              >
                <path
                  d={NODE_SQUIRCLE_PATH}
                  fill={styles.fill}
                  stroke={styles.stroke}
                  strokeWidth={isActive ? 2.2 : 1.3}
                />
                <text
                  x={NODE_WIDTH / 2}
                  y={27}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="600"
                  fill={styles.titleColor}
                >
                  {node.label.length > 20 ? `${node.label.slice(0, 18)}…` : node.label}
                </text>
                <text
                  x={NODE_WIDTH / 2}
                  y={49}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={styles.subColor}
                >
                  {node.sublabel.length > 22 ? `${node.sublabel.slice(0, 20)}…` : node.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspection Bar */}
      {activeNode && (
        <div className="px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-[var(--lf-accent-text)]">
              0{activeIndex + 1} / 0{nodes.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {activeNode.label}
            </span>
            {activeNode.sublabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono break-words">{activeNode.sublabel}</span>
              </>
            )}
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
            {activeNode.detail}
          </p>
        </div>
      )}
    </div>
  );
};
