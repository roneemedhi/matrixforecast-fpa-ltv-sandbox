import { Card, CardHeader, KpiCard, Badge } from '@/components/ui';
import { AreaChart, LineChart, BarChart } from '@/components/charts';
import { type ForecastBundle, fmtMoney, fmtMoneyFull, fmtPct } from '@/lib/forecast';

export function CashBurnView({ bundle }: { bundle: ForecastBundle }) {
  const { cash, kpi } = bundle;
  const labels = cash.map((c) => c.quarter.replace('20', "'"));

  const cashValues = cash.map((c) => c.cashBalance);
  const burnValues = cash.map((c) => c.netBurn);
  const revenueValues = cash.map((c) => c.revenue);
  const grossProfitValues = cash.map((c) => c.grossProfit);
  const opexValues = cash.map((c) => c.opex);

  const burning = kpi.netBurn < 0;
  const runwayYears = kpi.runwayMonths / 12;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Net Cash Burn"
          value={`${burning ? '-' : '+'}$${fmtMoney(Math.abs(kpi.netBurn), { compact: true })}/qtr`}
          delta={burning ? -6.2 : 8.4}
          deltaLabel="vs prior quarter"
          spark={burnValues}
          accent={burning ? 'signal-down' : 'brand'}
          footer={burning ? 'Consuming capital reserves' : 'Cash-flow positive position'}
        />
        <KpiCard
          label="Runway"
          value={kpi.runwayMonths >= 999 ? '∞' : `${kpi.runwayMonths.toFixed(0)} mo`}
          delta={burning ? -4.0 : 0}
          deltaLabel={runwayYears > 0 ? `${runwayYears.toFixed(1)} years remaining` : 'No burn'}
          spark={cash.map((c) => (c.runway >= 999 ? 120 : c.runway))}
          accent={kpi.runwayMonths >= 18 ? 'brand' : kpi.runwayMonths >= 12 ? 'signal-warn' : 'signal-down'}
          footer={kpi.runwayMonths >= 999 ? 'Self-sustaining operations' : 'At current burn trajectory'}
        />
        <KpiCard
          label="Cash Balance"
          value={`$${fmtMoney(kpi.arr > 0 ? cashValues[cashValues.length - 1] : 0, { compact: true })}`}
          delta={3.1}
          deltaLabel="vs opening balance"
          spark={cashValues}
          accent="signal-info"
          footer="Total liquid reserves"
        />
        <KpiCard
          label="Gross Margin"
          value={`${kpi.grossMarginPct.toFixed(1)}%`}
          delta={kpi.grossMarginPct >= 70 ? 1.2 : -2.4}
          deltaLabel="vs 70% target"
          spark={cash.map((c) => c.grossMarginPct)}
          accent={kpi.grossMarginPct >= 70 ? 'brand' : 'signal-warn'}
          footer="Signal-adjusted margin profile"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Cash Balance Trajectory"
            subtitle="Liquid reserves across the forecast horizon"
            action={<Badge tone={cashValues[cashValues.length - 1] > cashValues[0] ? 'brand' : 'warn'}>{cashValues[cashValues.length - 1] > cashValues[0] ? 'Accreting' : 'Depleting'}</Badge>}
          />
          <div className="px-5 pb-5 pt-4">
            <AreaChart values={cashValues} labels={labels} height={240} color="#60a5fa" formatValue={(v) => `$${fmtMoney(v, { compact: true })}`} />
          </div>
        </Card>

        <Card>
          <CardHeader title="P&L Composition" subtitle="Revenue, gross profit, and opex per quarter" />
          <div className="px-5 pb-5 pt-4">
            <LineChart
              series={[
                { name: 'Revenue', values: revenueValues, color: '#34d3ad' },
                { name: 'Gross Profit', values: grossProfitValues, color: '#60a5fa' },
                { name: 'OpEx', values: opexValues, color: '#fb7185' },
              ]}
              labels={labels}
              height={200}
              formatValue={(v) => `$${fmtMoney(v, { compact: true })}`}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Quarterly Net Burn" subtitle="Positive = cash generative, negative = consuming reserves" />
          <div className="px-5 pb-5 pt-4">
            <BarChart
              values={burnValues}
              labels={labels}
              height={180}
              color="#34d3ad"
              negativeColor="#fb7185"
              formatValue={(v) => `${v < 0 ? '-' : '+'}$${fmtMoney(Math.abs(v), { compact: true })}`}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Gross Margin Trend" subtitle="Signal-influenced margin profile" />
          <div className="px-5 pb-5 pt-4">
            <AreaChart values={cash.map((c) => c.grossMarginPct)} labels={labels} height={180} color="#34d3ad" formatValue={(v) => fmtPct(v, 1)} />
          </div>
        </Card>
      </div>

      {/* Ledger table */}
      <Card>
        <CardHeader title="Cash Burn Ledger" subtitle="Quarterly operating financials" action={<Badge tone="info">{cash.length} quarters</Badge>} />
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-medium">Quarter</th>
                <th className="px-3 py-3 font-medium text-right">Revenue</th>
                <th className="px-3 py-3 font-medium text-right">Gross Profit</th>
                <th className="px-3 py-3 font-medium text-right">OpEx</th>
                <th className="px-3 py-3 font-medium text-right">Net Burn</th>
                <th className="px-3 py-3 font-medium text-right">Cash Balance</th>
                <th className="px-5 py-3 font-medium text-right">Runway</th>
              </tr>
            </thead>
            <tbody>
              {cash.map((c) => (
                <tr key={c.quarter} className="border-b border-white/5 transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3 text-slate-300">{c.quarter}</td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-300">{fmtMoneyFull(c.revenue)}</td>
                  <td className="px-3 py-3 text-right tabular-num text-brand-300">{fmtMoneyFull(c.grossProfit)}</td>
                  <td className="px-3 py-3 text-right tabular-num text-rose-300">{fmtMoneyFull(c.opex)}</td>
                  <td className={`px-3 py-3 text-right tabular-num ${c.netBurn >= 0 ? 'text-brand-300' : 'text-rose-300'}`}>
                    {c.netBurn >= 0 ? '+' : '-'}{fmtMoneyFull(Math.abs(c.netBurn))}
                  </td>
                  <td className="px-3 py-3 text-right tabular-num text-slate-200">{fmtMoneyFull(c.cashBalance)}</td>
                  <td className="px-5 py-3 text-right tabular-num text-slate-400">
                    {c.runway >= 999 ? '∞' : `${c.runway.toFixed(1)} mo`}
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
