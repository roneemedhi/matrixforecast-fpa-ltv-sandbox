import { useMemo, useState } from 'react';
import { Activity, Gauge, TrendingUp, Sliders, Sparkles, Building2, ChevronRight } from 'lucide-react';
import { CacLtvView } from '@/views/CacLtvView';
import { CashBurnView } from '@/views/CashBurnView';
import { ProjectionsView } from '@/views/ProjectionsView';
import { ScenarioDrawer } from '@/components/ScenarioDrawer';
import { Badge } from '@/components/ui';
import {
  BASELINE_SIGNALS,
  forecast,
  type MacroSignals,
  type SignalKey,
  fmtPct,
} from '@/lib/forecast';

type TabKey = 'cac-ltv' | 'cash-burn' | 'projections';

const TABS: { key: TabKey; label: string; icon: typeof Activity; subtitle: string }[] = [
  { key: 'cac-ltv', label: 'CAC / LTV Trackers', icon: Activity, subtitle: 'Customer economics & cohort ledger' },
  { key: 'cash-burn', label: 'Cash Burn Ledgers', icon: Gauge, subtitle: 'Operating cash flow & runway' },
  { key: 'projections', label: 'Predictive Projections', icon: TrendingUp, subtitle: 'Multi-year forecast & EBITDA' },
];

export default function App() {
  const [tab, setTab] = useState<TabKey>('cac-ltv');
  const [signals, setSignals] = useState<MacroSignals>({ ...BASELINE_SIGNALS });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const bundle = useMemo(() => forecast(signals), [signals]);
  const baseline = useMemo(() => forecast(BASELINE_SIGNALS), []);

  const handleSignal = (key: SignalKey, value: number) => {
    setSignals((prev) => ({ ...prev, [key]: value }));
  };
  const handlePreset = (preset: MacroSignals) => setSignals({ ...preset });
  const handleReset = () => setSignals({ ...BASELINE_SIGNALS });

  const activePresetName = useMemo(() => {
    const entries: { name: string; signals: MacroSignals }[] = [
      { name: 'Base Case', signals: BASELINE_SIGNALS },
      { name: 'Recession', signals: { interestRate: 7.5, inflation: 5.2, marketDemand: -12, churnPressure: 4.5, acquisitionEfficiency: -18 } },
      { name: 'Soft Landing', signals: { interestRate: 4.0, inflation: 2.4, marketDemand: 3, churnPressure: 1.0, acquisitionEfficiency: -4 } },
      { name: 'Boom', signals: { interestRate: 2.75, inflation: 2.0, marketDemand: 28, churnPressure: -1.5, acquisitionEfficiency: 22 } },
    ];
    const match = entries.find((e) =>
      Object.keys(e.signals).every((k) => Math.abs(signals[k as SignalKey] - e.signals[k as SignalKey]) < 0.01),
    );
    return match?.name ?? 'Custom';
  }, [signals]);

  const arrDelta = ((bundle.kpi.arr - baseline.kpi.arr) / baseline.kpi.arr) * 100;

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-glow">
                <Sparkles className="h-5 w-5 text-ink-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-slate-50">MatrixForecast</span>
                  <span className="hidden rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:inline">
                    Director Tier
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">Corporate Finance Forecasting Platform</div>
              </div>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-lg border border-white/5 bg-ink-800/60 px-3 py-1.5 lg:flex">
                <Building2 className="h-3.5 w-3.5 text-slate-500" />
                <span className="text-xs text-slate-400">Helix Capital · Forecasting Desk</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
                <span className="text-xs font-medium text-slate-300">{activePresetName}</span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-lg border border-brand-500/15 bg-brand-500/5 px-2.5 py-1.5 sm:flex">
                <span className={`text-[11px] tabular-num ${arrDelta >= 0 ? 'text-brand-300' : 'text-rose-300'}`}>
                  ARR {arrDelta >= 0 ? '+' : ''}{fmtPct(arrDelta, 1)}
                </span>
              </div>
              <button
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-3.5 py-2 text-sm font-medium text-ink-950 shadow-glow transition-all hover:bg-brand-400 active:scale-[0.98]"
              >
                <Sliders className="h-4 w-4" />
                <span className="hidden sm:inline">Scenario Simulator</span>
                <span className="sm:hidden">Simulate</span>
              </button>
            </div>
          </div>

          {/* Tab navigation */}
          <nav className="flex gap-1 overflow-x-auto scrollbar-slim">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`group relative flex items-center gap-2.5 px-4 py-3 text-sm transition-colors ${
                    active ? 'text-slate-100' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Icon className={`h-4 w-4 transition-colors ${active ? 'text-brand-300' : 'text-slate-600 group-hover:text-slate-400'}`} />
                  <div className="text-left">
                    <div className="font-medium leading-tight">{t.label}</div>
                    <div className="hidden text-[10px] text-slate-600 sm:block">{t.subtitle}</div>
                  </div>
                  {active && <div className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-brand-400 to-brand-600" />}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div key={tab} className="animate-fade-in">
          {tab === 'cac-ltv' && <CacLtvView bundle={bundle} />}
          {tab === 'cash-burn' && <CashBurnView bundle={bundle} />}
          {tab === 'projections' && <ProjectionsView bundle={bundle} baseline={baseline} />}
        </div>

        {/* Footer */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/5 pt-6 text-xs text-slate-600 sm:flex-row">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Client-Side</Badge>
            <span>Deterministic simulation engine · no network calls</span>
          </div>
          <div className="text-slate-600">MatrixForecast © 2026 · Director-tier preview</div>
        </footer>
      </main>

      <ScenarioDrawer
        open={drawerOpen}
        signals={signals}
        onSignal={handleSignal}
        onPreset={handlePreset}
        onReset={handleReset}
        onClose={() => setDrawerOpen(false)}
        bundle={bundle}
        baseline={baseline}
      />
    </div>
  );
}
