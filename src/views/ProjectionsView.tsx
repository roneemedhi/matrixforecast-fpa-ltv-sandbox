import { Card, CardHeader, KpiCard, Badge } from '@/components/ui';
import { AreaChart, LineChart, BarChart, DonutChart } from '@/components/charts';
import { type ForecastBundle, fmtMoney, fmtMoneyFull, fmtPct } from '@/lib/forecast';

export function ProjectionsView({ bundle, baseline }: { bundle: ForecastBundle; baseline: ForecastBundle }) {
  const { projections, kpi } = bundle;
  const labels = projections.map((p) => String(p.year));

  const revValues = projections.map((p) => p.revenue);
  const ebitdaValues = projections.map((p) => p.ebitda);
  const arrValues = projections.map((p) => p.arr);
  const baseRevValues = baseline.projections.map((p) => p.revenue);

  const ebitdaPositive = kpi.ebitdaMarginPct >= 0;
  const cagrPositive = kpi.threeYearCagr >= 0;

  const marginSegments = [
    { label: 'Gross Margin', value: kpi.grossMarginPct, color: '#34d3ad' },
    { label: 'OpEx Share', value: 100 - kpi.grossMarginPct + kpi.ebitdaMarginPct, color: '#fb7185' },
    { label: 'EBITDA', value: Math.max(0, kpi.ebitdaMarginPct), color: '#60a5fa' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Year 3 ARR"
          value={`$${fmtMoney(kpi.arr, { compact: true })}`}
          delta={kpi.arrGrowth}
          deltaLabel="YoY growth"
          spark={arrValues}
          accent="brand"
          footer="Annual recurring revenue exit"
        />
        <KpiCard
          label="3-Year CAGR"
          value={`${kpi.threeYearCagr.toFixed(1)}%`}
          delta={cagrPositive ? 4.2 : -6.8}
          deltaLabel="compound annual"
          spark={arrValues}
          accent={cagrPositive ? 'brand' : 'signal-down'}
          footer="Compounded revenue growth rate"
        />
        <KpiCard
          label="EBITDA Margin"
          value={`${kpi.ebitdaMarginPct.toFixed(1)}%`}
          delta={ebitdaPositive ? 3.4 : -2.1}
          deltaLabel="exit margin"
          spark={projections.map((p) => p.ebitdaMarginPct)}
          accent={ebitdaPositive ? 'brand' : 'signal-down'}
          footer={ebitdaPositive ? 'Operating profitability' : 'Pre-profitability stage'}
        />
        <KpiCard
          label="Year 3 Revenue"
          value={`$${fmtMoney(revValues[revValues.length - 1], { compact: true })}`}
          delta={((revValues[2] - baseRevValues[2]) / baseRevValues[2]) * 100}
          deltaLabel="vs base case"
          spark={revValues}
          accent="signal-info"
          footer="Total annual recognized revenue"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue & EBITDA Trajectory"
            subtitle="Multi-year operating forecast"
            action={<Badge tone="info">vs Base Case</Badge>}
          />
          <div className="px-5 pb-5 pt-4">
            <LineChart
              series={[
                { name: 'Scenario Revenue', values: revValues, color: '#34d3ad' },
                { name: 'Base Case Revenue', values: baseRevValues, color: '#64748b' },
                { name: 'EBITDA', values: ebitdaValues, color: '#f59e2c' },
              ]}
              labels={labels}
              height={240}
              formatValue={(v) => `$${fmtMoney(v, { compact: true })}`}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Margin Composition" subtitle="Exit-year economics breakdown" />
          <div className="px-5 py-5">
            <DonutChart
              segments={marginSegments}
              centerLabel="EBITDA"
              centerValue={`${kpi.ebitdaMarginPct.toFixed(0)}%`}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="ARR Build" subtitle="Annual recurring revenue accumulation" />
          <div className="px-5 pb-5 pt-4">
            <AreaChart values={arrValues} labels={labels} height={200} color="#34d3ad" formatValue={(v) => `$${fmtMoney(v, { compact: true })}`} />
          </div>
        </Card>
        <Card>
          <CardHeader title="EBITDA by Year" subtitle="Operating income contribution" />
          <div className="px-5 pb-5 pt-4">
            <BarChart
              values={ebitdaValues}
              labels={labels}
              height={200}
              color="#60a5fa"
              negativeColor="#fb7185"
              formatValue={(v) => `$${fmtMoney(v, { compact: true })}`}
            />
          </div>
        </Card>
      </div>

      {/* Yearly projections table */}
      <Card>
        <CardHeader title="Multi-Year Projection Ledger" subtitle="Annualized operating model output" action={<Badge tone="info">{projections.length} years</Badge>} />
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-medium">Year</th>
                <th className="px-3 py-3 font-medium text-right">Revenue</th>
                <th className="px-3 py-3 font-medium text-right">Gross Profit</th>
                <th className="px-3 py-3 font-medium text-right">EBITDA</th>
                <th className="px-3 py-3 font-medium text-right">ARR</th>
                <th className="px-3 py-3 font-medium text-right">Growth</th>
                <th className="px-3 py-3 font-medium text-right">GM%</th>
                <th className="px-5 py-3 font-medium text-right">EBITDA%</th>
              </tr>
            </thead>
            <tbody>
              {projections.map((p) => (
                <tr key={p.year} className="border-b border-white/5 transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3 text-slate-300">{p.year}</td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-300">{fmtMoneyFull(p.revenue)}</td>
                  <td className="px-3 py-3 text-right tabular-num text-brand-300">{fmtMoneyFull(p.grossProfit)}</td>
                  <td className={`px-3 py-3 text-right tabular-num ${p.ebitda >= 0 ? 'text-blue-300' : 'text-rose-300'}`}>
                    {p.ebitda >= 0 ? '+' : '-'}{fmtMoneyFull(Math.abs(p.ebitda))}
                  </td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-200">{fmtMoneyFull(p.arr)}</td>
                  <td className={`px-3 py-3 text-right tabular-num ${p.growthPct >= 0 ? 'text-brand-300' : 'text-rose-300'}`}>
                    {p.growthPct >= 0 ? '+' : ''}{fmtPct(p.growthPct, 1)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-400">{fmtPct(p.grossMarginPct, 1)}</td>
                  <td className={`px-5 py-3 text-right tabular-num ${p.ebitdaMarginPct >= 0 ? 'text-blue-300' : 'text-rose-300'}`}>
                    {fmtPct(p.ebitdaMarginPct, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
