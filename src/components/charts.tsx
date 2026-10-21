import React, { useId, useState } from 'react';

// --- Shared helpers -------------------------------------------------------

type Point = { x: number; y: number };

function buildPath(values: number[], w: number, h: number, pad = 4, min?: number, max?: number): Point[] {
  const lo = min ?? Math.min(...values);
  const hi = max ?? Math.max(...values);
  const range = hi - lo || 1;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  return values.map((v, i) => ({
    x: pad + (i / (values.length - 1)) * innerW,
    y: pad + innerH - ((v - lo) / range) * innerH,
  }));
}

function smoothPath(pts: Point[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cx = (prev.x + curr.x) / 2;
    d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

// --- AreaChart -------------------------------------------------------------

type AreaChartProps = {
  values: number[];
  labels?: string[];
  height?: number;
  color?: string;
  showGrid?: boolean;
  highlightLast?: boolean;
  formatValue?: (v: number) => string;
};

export function AreaChart({
  values,
  labels,
  height = 180,
  color = '#34d3ad',
  showGrid = true,
  highlightLast = true,
  formatValue,
}: AreaChartProps) {
  const id = useId().replace(/:/g, '');
  const w = 600;
  const pad = 8;
  const pts = buildPath(values, w, height, pad);
  const linePath = smoothPath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${height - pad} L ${pts[0].x} ${height - pad} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {showGrid &&
          [0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={pad}
              x2={w - pad}
              y1={pad + (height - pad * 2) * f}
              y2={pad + (height - pad * 2) * f}
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="1"
            />
          ))}
        <path d={areaPath} fill={`url(#grad-${id})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        {highlightLast && pts.length > 0 && (
          <>
            <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="4" fill={color} />
            <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="8" fill={color} opacity="0.2" />
          </>
        )}
      </svg>
      {labels && (
        <div className="mt-2 flex justify-between px-1 text-[10px] uppercase tracking-wider text-slate-500">
          {labels.filter((_, i) => i % Math.ceil(labels.length / 6) === 0).map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      )}
      {highlightLast && formatValue && (
        <div className="mt-1 px-1 text-sm font-medium tabular-num text-slate-200">
          {formatValue(values[values.length - 1])}
        </div>
      )}
    </div>
  );
}

// --- LineChart (multi-series) ---------------------------------------------

type Series = { name: string; values: number[]; color: string };

type LineChartProps = {
  series: Series[];
  labels: string[];
  height?: number;
  formatValue?: (v: number) => string;
};

export function LineChart({ series, labels, height = 220, formatValue }: LineChartProps) {
  const id = useId().replace(/:/g, '');
  const w = 600;
  const pad = 10;
  const all = series.flatMap((s) => s.values);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${height}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * w;
          const idx = Math.round((x - pad) / (w - pad * 2) * (labels.length - 1));
          setHover(Math.max(0, Math.min(labels.length - 1, idx)));
        }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`lg-${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 0.33, 0.66, 1].map((f) => (
          <line key={f} x1={pad} x2={w - pad} y1={pad + (height - pad * 2) * f} y2={pad + (height - pad * 2) * f} stroke="rgba(148,163,184,0.07)" strokeWidth="1" />
        ))}
        {series.map((s, i) => {
          const pts = buildPath(s.values, w, height, pad, lo, hi);
          const path = smoothPath(pts);
          const areaPath = `${path} L ${pts[pts.length - 1].x} ${height - pad} L ${pts[0].x} ${height - pad} Z`;
          return (
            <g key={i}>
              <path d={areaPath} fill={`url(#lg-${id}-${i})`} />
              <path d={path} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
              {hover !== null && (
                <circle cx={pts[hover].x} cy={pts[hover].y} r="4" fill={s.color} stroke="#0a1120" strokeWidth="2" />
              )}
            </g>
          );
        })}
        {hover !== null && (
          <line
            x1={pad + (hover / (labels.length - 1)) * (w - pad * 2)}
            x2={pad + (hover / (labels.length - 1)) * (w - pad * 2)}
            y1={pad}
            y2={height - pad}
            stroke="rgba(148,163,184,0.25)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 px-1">
        {series.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-slate-400">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
            {s.name}
          </div>
        ))}
      </div>
      {hover !== null && formatValue && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-lg border border-white/10 bg-ink-900/95 px-3 py-1.5 text-xs shadow-glass">
          <div className="mb-0.5 text-[10px] uppercase tracking-wider text-slate-500">{labels[hover]}</div>
          {series.map((s, i) => (
            <div key={i} className="flex items-center gap-2 tabular-num">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
              <span className="text-slate-300">{formatValue(s.values[hover])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- BarChart --------------------------------------------------------------

type BarChartProps = {
  values: number[];
  labels: string[];
  height?: number;
  color?: string;
  negativeColor?: string;
  formatValue?: (v: number) => string;
};

export function BarChart({ values, labels, height = 160, color = '#34d3ad', negativeColor = '#fb7185', formatValue }: BarChartProps) {
  const w = 600;
  const pad = 8;
  const max = Math.max(...values.map(Math.abs));
  const barW = (w - pad * 2) / values.length;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <line x1={pad} x2={w - pad} y1={height / 2} y2={height / 2} stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
        {values.map((v, i) => {
          const barH = (Math.abs(v) / (max || 1)) * (height / 2 - pad);
          const isNeg = v < 0;
          const y = isNeg ? height / 2 : height / 2 - barH;
          const x = pad + i * barW + barW * 0.15;
          const bw = barW * 0.7;
          return (
            <g key={i}>
              <rect x={x} y={y} width={bw} height={Math.max(2, barH)} rx="2" fill={isNeg ? negativeColor : color} opacity="0.85" />
            </g>
          );
        })}
      </svg>
      <div className="mt-1.5 flex justify-between px-1 text-[10px] uppercase tracking-wider text-slate-500">
        {labels.filter((_, i) => i % Math.ceil(labels.length / 6) === 0).map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
      {formatValue && (
        <div className="mt-0.5 px-1 text-xs tabular-num text-slate-400">
          Peak: {formatValue(values.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0))}
        </div>
      )}
    </div>
  );
}

// --- DonutChart ------------------------------------------------------------

type DonutSegment = { label: string; value: number; color: string };

type DonutChartProps = {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
};

export function DonutChart({ segments, size = 140, thickness = 16, centerLabel, centerValue }: DonutChartProps) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = size / 2 - thickness / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} className="shrink-0">
        {segments.map((s, i) => {
          const frac = s.value / total;
          const dash = frac * circ;
          const el = (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
        {(centerLabel || centerValue) && (
          <text x={cx} y={cy - 2} textAnchor="middle" className="fill-slate-200 text-lg font-semibold tabular-num" style={{ fontSize: 18 }}>
            {centerValue}
          </text>
        )}
        {centerLabel && (
          <text x={cx} y={cy + 16} textAnchor="middle" className="fill-slate-500 text-[10px] uppercase tracking-wider" style={{ fontSize: 10 }}>
            {centerLabel}
          </text>
        )}
      </svg>
      <div className="space-y-1.5">
        {segments.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-slate-400">{s.label}</span>
            <span className="ml-auto tabular-num text-slate-300">{Math.round((s.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Sparkline -------------------------------------------------------------

type SparklineProps = { values: number[]; color?: string; height?: number; width?: number };

export function Sparkline({ values, color = '#34d3ad', height = 32, width = 90 }: SparklineProps) {
  const pad = 2;
  const pts = buildPath(values, width, height, pad);
  const path = smoothPath(pts);
  const id = useId().replace(/:/g, '');
  return (
    <svg width={width} height={height} className="inline-block">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L ${pts[pts.length - 1].x} ${height - pad} L ${pts[0].x} ${height - pad} Z`} fill={`url(#spark-${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

