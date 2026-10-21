import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Sparkline } from '@/components/charts';
import type { SignalKey } from '@/lib/forecast';

// --- Card ------------------------------------------------------------------

export function Card({ children, className = '', hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div className={`card-surface ${hover ? 'card-surface-hover' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/5 px-5 py-4">
      <div>
        <h3 className="text-sm font-semibold tracking-tight text-slate-100">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// --- KPI Card --------------------------------------------------------------

type KpiCardProps = {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  spark?: number[];
  sparkColor?: string;
  accent?: 'brand' | 'accent' | 'signal-up' | 'signal-down' | 'signal-warn' | 'signal-info';
  footer?: string;
};

const accentMap = {
  brand: '#34d3ad',
  accent: '#f59e2c',
  'signal-up': '#34d3ad',
  'signal-down': '#fb7185',
  'signal-warn': '#fbbf6a',
  'signal-info': '#60a5fa',
};

export function KpiCard({ label, value, delta, deltaLabel, spark, sparkColor, accent = 'brand', footer }: KpiCardProps) {
  const color = accentMap[accent];
  const positive = (delta ?? 0) >= 0;
  return (
    <Card hover className="relative overflow-hidden p-5">
      <div className="absolute right-0 top-0 h-20 w-20 rounded-full opacity-[0.07] blur-2xl" style={{ background: color }} />
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</span>
        {spark && spark.length > 1 && <Sparkline values={spark} color={sparkColor ?? color} />}
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-50 tabular-num">{value}</div>
      <div className="mt-2 flex items-center gap-2">
        {delta !== undefined && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-num ${
              positive ? 'bg-brand-500/10 text-brand-300' : 'bg-rose-500/10 text-rose-300'
            }`}
          >
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
        {deltaLabel && <span className="text-xs text-slate-500">{deltaLabel}</span>}
      </div>
      {footer && <p className="mt-2 text-xs text-slate-600">{footer}</p>}
    </Card>
  );
}

// --- SignalSlider ----------------------------------------------------------

type SignalSliderProps = {
  meta: { key: SignalKey; label: string; short: string; unit: string; min: number; max: number; step: number; baseline: number; description: string };
  value: number;
  onChange: (v: number) => void;
};

export function SignalSlider({ meta, value, onChange }: SignalSliderProps) {
  const fill = ((value - meta.min) / (meta.max - meta.min)) * 100;
  const drift = value - meta.baseline;
  const driftColor = drift > 0.01 ? 'text-rose-300' : drift < -0.01 ? 'text-brand-300' : 'text-slate-400';

  return (
    <div className="rounded-xl border border-white/5 bg-ink-700/50 p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-slate-200">{meta.label}</div>
          <div className="mt-0.5 text-xs text-slate-500">{meta.description}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold tabular-num text-slate-50">
            {value.toFixed(meta.step < 1 ? (meta.step < 0.5 ? 2 : 1) : 0)}
            <span className="ml-0.5 text-xs text-slate-500">{meta.unit}</span>
          </div>
          <div className={`text-[11px] tabular-num ${driftColor}`}>
            {drift === 0 ? 'baseline' : `${drift > 0 ? '+' : ''}${drift.toFixed(meta.step < 1 ? 2 : 0)}${meta.unit}`}
          </div>
        </div>
      </div>
      <input
        type="range"
        className="matrix-slider mt-3"
        min={meta.min}
        max={meta.max}
        step={meta.step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ ['--slider-fill' as string]: `${fill}%` }}
      />
    </div>
  );
}

// --- Badge -----------------------------------------------------------------

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'warn' | 'danger' | 'info' }) {
  const tones = {
    neutral: 'bg-slate-500/10 text-slate-400 border-slate-400/20',
    brand: 'bg-brand-500/10 text-brand-300 border-brand-400/20',
    warn: 'bg-accent-500/10 text-accent-400 border-accent-400/20',
    danger: 'bg-rose-500/10 text-rose-300 border-rose-400/20',
    info: 'bg-blue-500/10 text-blue-300 border-blue-400/20',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}
