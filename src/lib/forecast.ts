// MatrixForecast engine — 100% deterministic client-side model.
// Macro signals drive CAC, LTV, churn, and revenue trajectory via a small set of
// sensitivity coefficients. No network; pure functions.

export type SignalKey =
  | 'interestRate'
  | 'inflation'
  | 'marketDemand'
  | 'churnPressure'
  | 'acquisitionEfficiency';

export type MacroSignals = Record<SignalKey, number>;

export type SignalMeta = {
  key: SignalKey;
  label: string;
  short: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  baseline: number;
  description: string;
};

export const SIGNAL_META: SignalMeta[] = [
  { key: 'interestRate', label: 'Interest Rate', short: 'IR', unit: '%', min: 0, max: 12, step: 0.25, baseline: 5.25, description: 'Cost of capital. Higher rates compress valuations and raise CAC financing costs.' },
  { key: 'inflation', label: 'Inflation', short: 'INF', unit: '%', min: 0, max: 10, step: 0.1, baseline: 3.1, description: 'Wage and vendor inflation. Erodes gross margin and lifts CAC over time.' },
  { key: 'marketDemand', label: 'Market Demand', short: 'MD', unit: '%', min: -20, max: 40, step: 1, baseline: 6, description: 'Net new addressable demand growth. Drives organic pipeline and ARPU expansion.' },
  { key: 'churnPressure', label: 'Churn Pressure', short: 'CHURN', unit: '%', min: -3, max: 8, step: 0.25, baseline: 0, description: 'Exogenous churn delta (recession, competitor, regulation). Positive = more churn.' },
  { key: 'acquisitionEfficiency', label: 'Acquisition Efficiency', short: 'ACQ', unit: '%', min: -30, max: 40, step: 1, baseline: 0, description: 'Payback-channel efficiency. Positive lowers effective CAC, negative raises it.' },
];

export const BASELINE_SIGNALS: MacroSignals = SIGNAL_META.reduce((acc, m) => {
  acc[m.key] = m.baseline;
  return acc;
}, {} as MacroSignals);

export const SCENARIO_PRESETS: { name: string; signals: MacroSignals; tag: string }[] = [
  { name: 'Base Case', tag: 'Aligned with consensus', signals: { ...BASELINE_SIGNALS } },
  {
    name: 'Recession',
    tag: 'Hard landing',
    signals: { interestRate: 7.5, inflation: 5.2, marketDemand: -12, churnPressure: 4.5, acquisitionEfficiency: -18 },
  },
  {
    name: 'Soft Landing',
    tag: 'Cautious optimism',
    signals: { interestRate: 4.0, inflation: 2.4, marketDemand: 3, churnPressure: 1.0, acquisitionEfficiency: -4 },
  },
  {
    name: 'Boom',
    tag: 'Expansion cycle',
    signals: { interestRate: 2.75, inflation: 2.0, marketDemand: 28, churnPressure: -1.5, acquisitionEfficiency: 22 },
  },
];

export type Quarter = { year: number; q: number; label: string };

export function quarters(horizon: number, baseYear: number): Quarter[] {
  const out: Quarter[] = [];
  for (let i = 0; i < horizon; i++) {
    const year = baseYear + Math.floor(i / 4);
    const q = (i % 4) + 1;
    out.push({ year, q, label: `${year} Q${q}` });
  }
  return out;
}

export type CohortRow = {
  quarter: string;
  newCustomers: number;
  cac: number;
  ltv: number;
  paybackMonths: number;
  churnRate: number;
  contributionMargin: number;
  ltvCacRatio: number;
};

export type CashRow = {
  quarter: string;
  revenue: number;
  grossProfit: number;
  opex: number;
  netBurn: number;
  runway: number;
  cashBalance: number;
  grossMarginPct: number;
};

export type ProjectionRow = {
  year: number;
  revenue: number;
  grossProfit: number;
  ebitda: number;
  arr: number;
  customers: number;
  arpu: number;
  growthPct: number;
  grossMarginPct: number;
  ebitdaMarginPct: number;
};

export type ForecastBundle = {
  signals: MacroSignals;
  cohorts: CohortRow[];
  cash: CashRow[];
  projections: ProjectionRow[];
  kpi: {
    ltvCacRatio: number;
    paybackMonths: number;
    cac: number;
    ltv: number;
    netBurn: number;
    runwayMonths: number;
    arr: number;
    arrGrowth: number;
    grossMarginPct: number;
    ebitdaMarginPct: number;
    threeYearCagr: number;
  };
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// --- Sensitivity model -----------------------------------------------------

function cacFactor(s: MacroSignals): number {
  // Baseline 1.0. Inflation raises CAC, efficiency lowers it, rates raise financing cost mildly.
  const inflationF = 1 + (s.inflation - 3.1) / 100 * 0.55;
  const effF = 1 - (s.acquisitionEfficiency / 100) * 0.85;
  const rateF = 1 + (s.interestRate - 5.25) / 100 * 0.18;
  return clamp(inflationF * effF * rateF, 0.45, 2.6);
}

function arpuFactor(s: MacroSignals): number {
  // Demand expands ARPU; inflation compresses real ARPU slightly.
  const demandF = 1 + (s.marketDemand / 100) * 0.6;
  const inflationF = 1 - (s.inflation - 3.1) / 100 * 0.3;
  return clamp(demandF * inflationF, 0.6, 1.7);
}

function churnDelta(s: MacroSignals): number {
  return s.churnPressure; // percentage points added to baseline churn
}

function grossMarginFactor(s: MacroSignals): number {
  // Inflation erodes margin, demand expands pricing power.
  const inflationF = -(s.inflation - 3.1) * 0.8; // pp
  const demandF = (s.marketDemand / 100) * 6; // pp
  return clamp(inflationF + demandF, -14, 12);
}

function opexFactor(s: MacroSignals): number {
  // Rates raise financing costs; inflation lifts wage cost.
  const rateF = 1 + (s.interestRate - 5.25) / 100 * 0.12;
  const inflationF = 1 + (s.inflation - 3.1) / 100 * 0.45;
  return clamp(rateF * inflationF, 0.85, 1.5);
}

// --- Baseline business state ----------------------------------------------

const BASE_CAC = 1180;
const BASE_ARPU = 6400; // annual
const BASE_GROSS_MARGIN = 0.74;
const BASE_CHURN = 0.22; // annual logo churn
const BASE_OPEX = 4_200_000; // quarterly, scales
const START_CUSTOMERS = 5400;
const START_CASH = 58_000_000;
const NEW_CUSTOMERS_BASE = 920; // per quarter baseline

// --- Forecast --------------------------------------------------------------

export function forecast(signals: MacroSignals): ForecastBundle {
  const horizon = 12; // 3 years of quarters
  const baseYear = 2026;
  const qs = quarters(horizon, baseYear);

  const cacF = cacFactor(signals);
  const arpuF = arpuFactor(signals);
  const churnAdd = churnDelta(signals);
  const gmDeltaPct = grossMarginFactor(signals);
  const opexF = opexFactor(signals);

  let customers = START_CUSTOMERS;
  let cash = START_CASH;

  const cohorts: CohortRow[] = [];
  const cashRows: CashRow[] = [];

  for (let i = 0; i < horizon; i++) {
    const label = qs[i].label;
    const arpu = BASE_ARPU * arpuF * (1 + (i / horizon) * (signals.marketDemand / 100) * 0.4);
    const grossMarginPct = clamp(BASE_GROSS_MARGIN + gmDeltaPct / 100, 0.4, 0.92);
    const annualChurn = clamp(BASE_CHURN + churnAdd / 100, 0.04, 0.45);
    const churnThisQ = 1 - Math.pow(1 - annualChurn, 0.25);
    const newCust = Math.round(NEW_CUSTOMERS_BASE * (1 + (signals.marketDemand / 100) * 0.5) * (1 - i * 0.015));
    const lostCust = Math.round(customers * churnThisQ);
    customers = Math.max(800, customers + newCust - lostCust);

    const cac = BASE_CAC * cacF * (1 + i * 0.004);
    const ltv = (arpu * grossMarginPct) / Math.max(0.02, annualChurn);
    const paybackMonths = (cac / Math.max(1, arpu * grossMarginPct)) * 12;
    const contributionMargin = arpu * grossMarginPct;
    const ltvCacRatio = ltv / cac;

    cohorts.push({
      quarter: label,
      newCustomers: newCust,
      cac: Math.round(cac),
      ltv: Math.round(ltv),
      paybackMonths: +paybackMonths.toFixed(1),
      churnRate: +(annualChurn * 100).toFixed(1),
      contributionMargin: Math.round(contributionMargin),
      ltvCacRatio: +ltvCacRatio.toFixed(2),
    });

    const arr = customers * arpu;
    const revenue = arr / 4;
    const grossProfit = revenue * grossMarginPct;
    const opex = BASE_OPEX * opexF * (1 + i * 0.018);
    const netBurn = grossProfit - opex;
    cash = Math.max(0, cash + netBurn);
    const runwayMonths = netBurn < 0 ? (cash / Math.abs(netBurn)) * 3 : 999;

    cashRows.push({
      quarter: label,
      revenue: Math.round(revenue),
      grossProfit: Math.round(grossProfit),
      opex: Math.round(opex),
      netBurn: Math.round(netBurn),
      runway: +runwayMonths.toFixed(1),
      cashBalance: Math.round(cash),
      grossMarginPct: +(grossMarginPct * 100).toFixed(1),
    });
  }

  // Yearly projections
  const projections: ProjectionRow[] = [];
  for (let y = 0; y < 3; y++) {
    const slice = cashRows.slice(y * 4, y * 4 + 4);
    const revenue = slice.reduce((a, r) => a + r.revenue, 0);
    const grossProfit = slice.reduce((a, r) => a + r.grossProfit, 0);
    const opex = slice.reduce((a, r) => a + r.opex, 0);
    const ebitda = grossProfit - opex;
    const lastCohort = cohorts[y * 4 + 3];
    const lastArr = lastCohort ? slice[3].revenue * 4 : 0;
    const firstArr = y === 0 ? START_CUSTOMERS * BASE_ARPU * arpuF : projections[y - 1].arr;
    const growthPct = firstArr > 0 ? ((lastArr - firstArr) / firstArr) * 100 : 0;
    const endCustomers = START_CUSTOMERS + cohorts.slice(0, y * 4 + 4).reduce((a, c) => a + c.newCustomers, 0);
    projections.push({
      year: baseYear + y,
      revenue: Math.round(revenue),
      grossProfit: Math.round(grossProfit),
      ebitda: Math.round(ebitda),
      arr: Math.round(lastArr),
      customers: Math.max(800, Math.round(endCustomers)),
      arpu: Math.round(BASE_ARPU * arpuF),
      growthPct: +growthPct.toFixed(1),
      grossMarginPct: +((grossProfit / revenue) * 100).toFixed(1),
      ebitdaMarginPct: revenue > 0 ? +((ebitda / revenue) * 100).toFixed(1) : 0,
    });
  }

  const latest = cohorts[cohorts.length - 1];
  const latestCash = cashRows[cashRows.length - 1];
  const startArr = START_CUSTOMERS * BASE_ARPU * arpuF;
  const endArr = latestCash.revenue * 4;
  const cagr = endArr > 0 && startArr > 0 ? (Math.pow(endArr / startArr, 1 / 3) - 1) * 100 : 0;

  return {
    signals,
    cohorts,
    cash: cashRows,
    projections,
    kpi: {
      ltvCacRatio: latest.ltvCacRatio,
      paybackMonths: latest.paybackMonths,
      cac: latest.cac,
      ltv: latest.ltv,
      netBurn: latestCash.netBurn,
      runwayMonths: latestCash.runway,
      arr: endArr,
      arrGrowth: projections[projections.length - 1].growthPct,
      grossMarginPct: latestCash.grossMarginPct,
      ebitdaMarginPct: projections[projections.length - 1].ebitdaMarginPct,
      threeYearCagr: +cagr.toFixed(1),
    },
  };
}

export function fmtMoney(n: number, opts?: { compact?: boolean; decimals?: number }): string {
  const decimals = opts?.decimals ?? 0;
  if (opts?.compact) {
    const abs = Math.abs(n);
    if (abs >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  }
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function fmtMoneyFull(n: number): string {
  return '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fmtPct(n: number, decimals = 1): string {
  return (n >= 0 ? '' : '') + n.toFixed(decimals) + '%';
}
