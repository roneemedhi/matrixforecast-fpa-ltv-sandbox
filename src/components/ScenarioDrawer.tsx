import { X, RotateCcw, Sliders, Sparkles, TrendingUp, TrendingDown, Gauge } from 'lucide-react';
import { SignalSlider, Badge } from '@/components/ui';
import { SIGNAL_META, SCENARIO_PRESETS, type MacroSignals, type SignalKey, type ForecastBundle, fmtPct } from '@/lib/forecast';

type Props = {
  open: boolean;
  signals: MacroSignals;
  onSignal: (key: SignalKey, value: number) => void;
  onPreset: (signals: MacroSignals) => void;
  onReset: () => void;
  onClose: () => void;
  bundle: ForecastBundle;
  baseline: ForecastBundle;
};

export function ScenarioDrawer({ open, signals, onSignal, onPreset, onReset, onClose, bundle, baseline }: Props) {
  const arrDelta = ((bundle.kpi.arr - baseline.kpi.arr) / baseline.kpi.arr) * 100;
  const ebitdaDelta = bundle.kpi.ebitdaMarginPct - baseline.kpi.ebitdaMarginPct;
  const runwayDelta = bundle.kpi.runwayMonths - baseline.kpi.runwayMonths;
  const ltvCacDelta = bundle.kpi.ltvCacRatio - baseline.kpi.ltvCacRatio;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-ink-900/95 backdrop-blur-xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-500/10 text-brand-300">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Predictive Scenario Engine</h2>
              <p className="text-xs text-slate-500">Manipulate macro signals, observe trajectory</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="scrollbar-slim flex-1 overflow-y-auto px-5 py-4">
          {/* Presets */}
          <div className="mb-5">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">Scenario Presets</div>
            <div className="grid grid-cols-2 gap-2">
              {SCENARIO_PRESETS.map((preset) => {
                const active = SIGNAL_META.every((m) => Math.abs(signals[m.key] - preset.signals[m.key]) < 0.01);
                return (
                  <button
                    key={preset.name}
                    onClick={() => onPreset(preset.signals)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'border-brand-500/40 bg-brand-500/10 shadow-glow'
                        : 'border-white/5 bg-ink-800/50 hover:border-brand-500/20 hover:bg-ink-700/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {preset.name === 'Boom' && <TrendingUp className="h-3.5 w-3.5 text-brand-300" />}
                      {preset.name === 'Recession' && <TrendingDown className="h-3.5 w-3.5 text-rose-300" />}
                      {preset.name !== 'Boom' && preset.name !== 'Recession' && <Gauge className="h-3.5 w-3.5 text-slate-400" />}
                      <span className="text-xs font-semibold text-slate-200">{preset.name}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{preset.tag}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="mb-5 space-y-3">
            <div className="mb-1 flex items-center justify-between">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Macro-Economic Signals</div>
              <button
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            {SIGNAL_META.map((meta) => (
              <SignalSlider
                key={meta.key}
                meta={meta}
                value={signals[meta.key]}
                onChange={(v) => onSignal(meta.key, v)}
              />
            ))}
          </div>

          {/* Live delta summary */}
          <div className="rounded-xl border border-brand-500/15 bg-gradient-to-br from-brand-500/[0.08] to-transparent p-4">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-300" />
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-200">Live Scenario Delta</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DeltaStat label="ARR" value={fmtPct(arrDelta, 1)} positive={arrDelta >= 0} />
              <DeltaStat label="EBITDA Margin" value={`${ebitdaDelta >= 0 ? '+' : ''}${fmtPct(ebitdaDelta, 1)}`} positive={ebitdaDelta >= 0} />
              <DeltaStat label="LTV:CAC" value={`${ltvCacDelta >= 0 ? '+' : ''}${ltvCacDelta.toFixed(2)}×`} positive={ltvCacDelta >= 0} />
              <DeltaStat
                label="Runway"
                value={`${runwayDelta >= 0 ? '+' : ''}${runwayDelta === 0 ? '0' : Math.abs(runwayDelta) >= 999 ? '∞' : runwayDelta.toFixed(0)} mo`}
                positive={runwayDelta >= 0}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/5 bg-ink-800/50 px-3 py-2.5">
            <Badge tone="info">Simulated</Badge>
            <span className="text-[11px] text-slate-500">
              All figures recompute in real time. No data leaves your browser.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}

function DeltaStat({ label, value, positive }: { label: string; value: string; positive: boolean }) {
  return (
    <div className="rounded-lg bg-ink-800/60 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-0.5 text-sm font-semibold tabular-num ${positive ? 'text-brand-300' : 'text-rose-300'}`}>
        {value}
      </div>
    </div>
  );
}
