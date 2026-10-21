import { Card, CardHeader, KpiCard, Badge } from '@/components/ui';
import { AreaChart, LineChart, BarChart, DonutChart } from '@/components/charts';
import { type ForecastBundle, fmtMoney, fmtMoneyFull, fmtPct } from '@/lib/forecast';

export function CacLtvView({ bundle }: { bundle: ForecastBundle }) {
  const { cohorts, kpi } = bundle;
  const labels = cohorts.map((c) => c.quarter.replace('20', "'"));

  const cacValues = cohorts.map((c) => c.cac);
  const ltvValues = cohorts.map((c) => c.ltv);
  const ratioValues = cohorts.map((c) => c.ltvCacRatio);
  const churnValues = cohorts.map((c) => c.churnRate);
  const newCustValues = cohorts.map((c) => c.newCustomers);

  const ltvHealthy = kpi.ltvCacRatio >= 3;
  const paybackHealthy = kpi.paybackMonths <= 12;

  const donutSegments = [
    { label: 'Contribution Margin', value: kpi.ltv * 0.62, color: '#34d3ad' },
    { label: 'CAC Recovery', value: kpi.cac, color: '#f59e2c' },
    { label: 'Net Lifetime Value', value: Math.max(0, kpi.ltv - kpi.cac - kpi.ltv * 0.62), color: '#60a5fa' },
  ];

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="LTV : CAC Ratio"
          value={`${kpi.ltvCacRatio.toFixed(2)}×`}
          delta={kpi.ltvCacRatio >= 3 ? 12.4 : -8.2}
          deltaLabel="vs 3.0× target"
          spark={ratioValues}
          accent={ltvHealthy ? 'brand' : 'signal-down'}
          footer={ltvHealthy ? 'Above the 3× director threshold' : 'Below healthy acquisition threshold'}
        />
        <KpiCard
          label="CAC"
          value={`$${fmtMoney(kpi.cac)}`}
          delta={-4.1}
          deltaLabel="vs prior quarter"
          spark={cacValues}
          accent="accent"
          footer="Blended customer acquisition cost"
        />
        <KpiCard
          label="LTV"
          value={`$${fmtMoney(kpi.ltv)}`}
          delta={6.8}
          deltaLabel="vs prior quarter"
          spark={ltvValues}
          accent="brand"
          footer="Gross-margin weighted lifetime value"
        />
        <KpiCard
          label="Payback Period"
          value={`${kpi.paybackMonths.toFixed(1)} mo`}
          delta={paybackHealthy ? -3.2 : 4.5}
          deltaLabel="vs 12 mo target"
          spark={cohorts.map((c) => c.paybackMonths)}
          accent={paybackHealthy ? 'brand' : 'signal-warn'}
          footer={paybackHealthy ? 'Within target payback window' : 'Exceeds target payback window'}
        />
      </div>

      {/* Main charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="CAC vs LTV Trajectory"
            subtitle="Quarterly customer economics across the forecast horizon"
            action={<Badge tone={ltvHealthy ? 'brand' : 'danger'}>{ltvHealthy ? 'Healthy' : 'At Risk'}</Badge>}
          />
          <div className="px-5 pb-5 pt-4">
            <LineChart
              series={[
                { name: 'CAC', values: cacValues, color: '#f59e2c' },
                { name: 'LTV', values: ltvValues, color: '#34d3ad' },
              ]}
              labels={labels}
              height={240}
              formatValue={(v) => fmtMoneyFull(v)}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Lifetime Value Composition" subtitle="Value flow per acquired customer" />
          <div className="px-5 py-5">
            <DonutChart
              segments={donutSegments}
              centerLabel="Net LTV"
              centerValue={`$${fmtMoney(kpi.ltv, { compact: true })}`}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="LTV : CAC Ratio" subtitle="Target ≥ 3.0× for director-tier confidence" />
          <div className="px-5 pb-5 pt-4">
            <AreaChart values={ratioValues} labels={labels} height={160} color="#34d3ad" formatValue={(v) => `${v.toFixed(2)}×`} />
          </div>
        </Card>
        <Card>
          <CardHeader title="New Customer Acquisition" subtitle="Quarterly net-new logo additions" />
          <div className="px-5 pb-5 pt-4">
            <BarChart values={newCustValues} labels={labels} height={160} color="#60a5fa" formatValue={(v) => `${fmtMoney(v, { compact: true })} logos`} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Annual Logo Churn" subtitle="Signal-adjusted churn trajectory" action={<Badge tone={kpi.grossMarginPct >= 70 ? 'brand' : 'warn'}>{fmtPct(churnValues[churnValues.length - 1], 1)}</Badge>} />
          <div className="px-5 pb-5 pt-4">
            <AreaChart values={churnValues} labels={labels} height={160} color="#fbbf6a" formatValue={(v) => fmtPct(v, 1)} />
          </div>
        </Card>
      </div>

      {/* Ledger table */}
      <Card>
        <CardHeader title="Cohort Ledger" subtitle="Per-quarter customer economics detail" action={<Badge tone="info">{cohorts.length} quarters</Badge>} />
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-medium">Quarter</th>
                <th className="px-3 py-3 font-medium text-right">New Logos</th>
                <th className="px-3 py-3 font-medium text-right">CAC</th>
                <th className="px-3 py-3 font-medium text-right">LTV</th>
                <th className="px-3 py-3 font-medium text-right">LTV:CAC</th>
                <th className="px-3 py-3 font-medium text-right">Payback</th>
                <th className="px-3 py-3 font-medium text-right">Churn</th>
                <th className="px-5 py-3 font-medium text-right">Margin $</th>
              </tr>
            </thead>
            <tbody>
              {cohorts.map((c) => (
                <tr key={c.quarter} className="border-b border-white/5 transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3 text-slate-300">{c.quarter}</td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-300">{fmtMoney(c.newCustomers)}</td>
                  <td className="px-3 py-3 text-right tabular-num text-accent-400">{fmtMoneyFull(c.cac)}</td>
                  <td className="px-3 py-3 text-right tabular-num text-brand-300">{fmtMoneyFull(c.ltv)}</td>
                  <td className="px-3 py-3 text-right tabular-num">
                    <span className={c.ltvCacRatio >= 3 ? 'text-brand-300' : c.ltvCacRatio >= 1.5 ? 'text-accent-400' : 'text-rose-300'}>
                      {c.ltvCacRatio.toFixed(2)}×
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-400">{c.paybackMonths} mo</td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-400">{fmtPct(c.churnRate, 1)}</td>
                  <td className="px-5 py-3 text-right tabular-num text-slate-300">{fmtMoneyFull(c.contributionMargin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
