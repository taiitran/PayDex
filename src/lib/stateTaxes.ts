export type FilingStatus = 'single' | 'joint' | 'head'
export type Bracket = readonly [start: number, percent: number]

type Schedule = {
  brackets: readonly Bracket[]
  deduction?: number
  credit?: number
}

type StateRule = { name: string; single: Schedule; joint?: Schedule; head?: Schedule }

function schedule(rates: readonly Bracket[], deduction = 0, credit = 0): Schedule {
  return { brackets: rates, deduction, credit }
}

function flat(name: string, rate: number, single = 0, joint = single, head = single): StateRule {
  const rates: Bracket[] = [[0, rate]]
  return { name, single: schedule(rates, single), joint: schedule(rates, joint), head: schedule(rates, head) }
}

function graduated(name: string, single: Schedule, joint = single, head?: Schedule): StateRule {
  return { name, single, joint, head }
}

const californiaRates = [1, 2, 4, 6, 8, 9.3, 10.3, 11.3, 12.3]
const california = (starts: number[], deduction: number, credit: number) =>
  schedule(starts.map((start, index) => [start, californiaRates[index]]), deduction, credit)
const hawaii: Bracket[] = [[0, 1.4], [9600, 3.2], [14400, 5.5], [19200, 6.4], [24000, 6.8], [36000, 7.2], [48000, 7.6], [125000, 7.9], [175000, 8.25], [225000, 9], [275000, 10], [325000, 11]]
const dc: Bracket[] = [[0, 4], [10000, 6], [40000, 6.5], [60000, 8.5], [250000, 9.25], [500000, 9.75], [1000000, 10.75]]
// NJ-WT percentage method, annual payroll period. Each row is [lower limit, percent, base withholding].
// https://www.nj.gov/treasury/taxation/pdf/NJWithholdingRateTablesPercentageMethod.pdf
const njWithholding = {
  A: [[0, 1.5, 0], [20000, 2, 300], [35000, 3.9, 600], [40000, 6.1, 795],
    [75000, 7, 2930], [500000, 9.9, 32680], [1000000, 11.8, 82180]],
  B: [[0, 1.5, 0], [20000, 2, 300], [50000, 2.7, 900], [70000, 3.9, 1440],
    [80000, 6.1, 1830], [150000, 7, 6100], [500000, 9.9, 30600], [1000000, 11.8, 80100]],
} as const
const njFamily = schedule(njWithholding.B.map(([start, rate]) => [start, rate]))
const va: Bracket[] = [[0, 2], [3000, 3], [5000, 5], [17000, 5.75]]
const wv: Bracket[] = [[0, 2.11], [10000, 2.81], [25000, 3.16], [40000, 4.22], [60000, 4.58]]
const sc: Bracket[] = [[0, 1.99], [30000, 5.21]]
const mo: Bracket[] = [[1348, 2], [2696, 2.5], [4044, 3], [5392, 3.5], [6740, 4], [8088, 4.5], [9436, 4.7]]
const ri: Bracket[] = [[0, 3.75], [82050, 4.75], [186450, 5.99]]

// Baseline state schedules: https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/
// Later state guidance includes AZ HB 4168, AR Act 2, CA 2026 Schedule 540,
// GA's 2026 income tax changes, OH's 2026 IT 1040, SC Act 110, UT Chapter 250, and WV SB 392.
// Amounts represent wage income, with basic deductions and exemptions where modeled.
const rules = {
  AL: graduated('Alabama', schedule([[0, 2], [500, 4], [3000, 5]], 4000), schedule([[0, 2], [1000, 4], [6000, 5]], 8000)),
  AK: flat('Alaska', 0),
  AZ: flat('Arizona', 2.5, 16100, 32200, 24150),
  AR: graduated('Arkansas',
    schedule([[5600, 2], [11200, 3], [16000, 3.4], [26400, 3.7]], 2470, 29),
    schedule([[5600, 2], [11200, 3], [16000, 3.4], [26400, 3.7]], 4940, 58)),
  CA: graduated('California',
    california([0, 11456, 27157, 42861, 59498, 75197, 384109, 460927, 768213], 5900, 158),
    california([0, 22912, 54314, 85722, 118996, 150394, 768218, 921854, 1536426], 11800, 316),
    california([0, 22927, 54316, 70018, 86654, 102356, 522385, 626864, 1044771], 11800, 158)),
  CO: flat('Colorado', 4.4, 16100, 32200, 24150),
  CT: graduated('Connecticut',
    schedule([[0, 2], [10000, 4.5], [50000, 5.5], [100000, 6], [200000, 6.5], [250000, 6.9], [500000, 6.99]], 15000),
    schedule([[0, 2], [20000, 4.5], [100000, 5.5], [200000, 6], [400000, 6.5], [500000, 6.9], [1000000, 6.99]], 24000),
    schedule([[0, 2], [16000, 4.5], [80000, 5.5], [160000, 6], [320000, 6.5], [400000, 6.9], [800000, 6.99]], 19000)),
  DE: graduated('Delaware',
    schedule([[2000, 2.2], [5000, 3.9], [10000, 4.8], [20000, 5.2], [25000, 5.55], [60000, 6.6]], 3250, 110),
    schedule([[2000, 2.2], [5000, 3.9], [10000, 4.8], [20000, 5.2], [25000, 5.55], [60000, 6.6]], 6500, 220)),
  DC: graduated('Washington, D.C.', schedule(dc, 16100), schedule(dc, 32200), schedule(dc, 24150)),
  FL: flat('Florida', 0),
  GA: flat('Georgia', 4.99, 15000, 30000),
  HI: graduated('Hawaii', schedule(hawaii, 5544), schedule(hawaii.map(([start, rate]) => [start * 2, rate]), 11088),
    schedule(hawaii.map(([start, rate]) => [start * 1.5, rate]), 7744)),
  ID: graduated('Idaho', schedule([[4811, 5.3]], 16100), schedule([[9622, 5.3]], 32200), schedule([[4811, 5.3]], 24150)),
  IL: flat('Illinois', 4.95, 2925, 5850),
  IN: flat('Indiana', 2.95, 1000, 2000),
  IA: graduated('Iowa', schedule([[0, 3.8]], 16100, 40), schedule([[0, 3.8]], 32200, 80), schedule([[0, 3.8]], 24150, 40)),
  KS: graduated('Kansas', schedule([[0, 5.2], [23000, 5.58]], 12765), schedule([[0, 5.2], [46000, 5.58]], 26560),
    schedule([[0, 5.2], [23000, 5.58]], 18670)),
  KY: flat('Kentucky', 3.5, 3360),
  LA: flat('Louisiana', 3, 12875, 25750, 25750),
  ME: graduated('Maine', schedule([[0, 5.8], [27399, 6.75], [64849, 7.15]], 13650),
    schedule([[0, 5.8], [54849, 6.75], [129749, 7.15]], 27300)),
  MD: graduated('Maryland',
    schedule([[0, 2], [1000, 3], [2000, 4], [3000, 4.75], [100000, 5], [125000, 5.25], [150000, 5.5], [250000, 5.75], [500000, 6.25], [1000000, 6.5]], 3350),
    schedule([[0, 2], [1000, 3], [2000, 4], [3000, 4.75], [150000, 5], [175000, 5.25], [225000, 5.5], [300000, 5.75], [600000, 6.25], [1200000, 6.5]], 6700)),
  MA: graduated('Massachusetts', schedule([[0, 5]], 4400), schedule([[0, 5]], 8800), schedule([[0, 5]], 6800)),
  MI: flat('Michigan', 4.25, 5900, 11800),
  MN: graduated('Minnesota', schedule([[0, 5.35], [33310, 6.8], [109430, 7.85], [203150, 9.85]], 15300),
    schedule([[0, 5.35], [48700, 6.8], [193480, 7.85], [337930, 9.85]], 30600),
    schedule([[0, 5.35], [41010, 6.8], [164800, 7.85], [270060, 9.85]], 22950)),
  MS: graduated('Mississippi', schedule([[10000, 4]], 8300), schedule([[10000, 4]], 16600), schedule([[10000, 4]], 14000)),
  MO: graduated('Missouri', schedule(mo, 16100), schedule(mo, 32200), schedule(mo, 24150)),
  MT: graduated('Montana', schedule([[0, 4.7], [47500, 5.65]], 16100), schedule([[0, 4.7], [95000, 5.65]], 32200),
    schedule([[0, 4.7], [71250, 5.65]], 24150)),
  NE: graduated('Nebraska', schedule([[0, 2.46], [4130, 3.51], [24760, 4.55]], 8850, 176),
    schedule([[0, 2.46], [8250, 3.51], [49530, 4.55]], 17700, 352)),
  NV: flat('Nevada', 0),
  NH: flat('New Hampshire', 0),
  NJ: graduated('New Jersey', schedule(njWithholding.A.map(([start, rate]) => [start, rate])), njFamily, njFamily),
  NM: graduated('New Mexico', schedule([[0, 1.5], [5500, 3.2], [16500, 4.3], [33500, 4.7], [66500, 4.9], [210000, 5.9]], 16100),
    schedule([[0, 1.5], [8000, 3.2], [25000, 4.3], [50000, 4.7], [100000, 4.9], [315000, 5.9]], 32200),
    schedule([[0, 1.5], [8000, 3.2], [25000, 4.3], [50000, 4.7], [100000, 4.9], [315000, 5.9]], 24150)),
  NY: graduated('New York',
    schedule([[0, 3.9], [8500, 4.4], [11700, 5.15], [13900, 5.4], [80650, 5.9], [215400, 6.85], [1077550, 9.65], [5000000, 10.3], [25000000, 10.9]], 8000),
    schedule([[0, 3.9], [17150, 4.4], [23600, 5.15], [27900, 5.4], [161550, 5.9], [323200, 6.85], [2155350, 9.65], [5000000, 10.3], [25000000, 10.9]], 16050),
    schedule([[0, 3.9], [12800, 4.4], [17650, 5.15], [20900, 5.4], [107650, 5.9], [269300, 6.85], [1616450, 9.65], [5000000, 10.3], [25000000, 10.9]], 11200)),
  NC: flat('North Carolina', 3.99, 12750, 25500, 19125),
  ND: graduated('North Dakota', schedule([[48475, 1.95], [244825, 2.5]], 16100),
    schedule([[80975, 1.95], [298075, 2.5]], 32200), schedule([[64925, 1.95], [271150, 2.5]], 24150)),
  OH: graduated('Ohio', schedule([[26050, 2.75]])),
  OK: graduated('Oklahoma', schedule([[3750, 2.5], [4900, 3.5], [7200, 4.5]], 7350),
    schedule([[7500, 2.5], [9800, 3.5], [14400, 4.5]], 14700), schedule([[7500, 2.5], [9800, 3.5], [14400, 4.5]], 10350)),
  OR: graduated('Oregon', schedule([[0, 4.75], [4550, 6.75], [11400, 8.75], [125000, 9.9]], 2910, 256),
    schedule([[0, 4.75], [9100, 6.75], [22800, 8.75], [250000, 9.9]], 5820, 512),
    schedule([[0, 4.75], [9100, 6.75], [22800, 8.75], [250000, 9.9]], 4685, 256)),
  PA: flat('Pennsylvania', 3.07),
  RI: graduated('Rhode Island', schedule(ri, 16450), schedule(ri, 32900), schedule(ri, 20900)),
  SC: graduated('South Carolina', schedule(sc, 15000), schedule(sc, 30000), schedule(sc, 22500)),
  SD: flat('South Dakota', 0),
  TN: flat('Tennessee', 0),
  TX: flat('Texas', 0),
  UT: flat('Utah', 4.45),
  VT: graduated('Vermont', schedule([[0, 3.35], [49400, 6.6], [119700, 7.6], [249700, 8.75]], 12950),
    schedule([[0, 3.35], [82500, 6.6], [199450, 7.6], [304000, 8.75]], 25900)),
  VA: graduated('Virginia', schedule(va, 9680), schedule(va, 19360)),
  WA: flat('Washington', 0),
  WV: graduated('West Virginia', schedule(wv, 2000), schedule(wv, 4000)),
  WI: graduated('Wisconsin', schedule([[0, 3.5], [15110, 4.4], [51950, 5.3], [332720, 7.65]], 14660),
    schedule([[0, 3.5], [20150, 4.4], [69260, 5.3], [443630, 7.65]], 27240)),
  WY: flat('Wyoming', 0),
} satisfies Record<string, StateRule>

export type StateCode = keyof typeof rules

// 2026 employee rates, including workforce development in SUI.
// https://www.nj.gov/labor/ea/employer-services/rate-info/index.shtml
export const NJ_INSURANCE = {
  njFli: { label: 'NJ Family Leave Ins', rate: .23, cap: 171100 },
  njSdi: { label: 'NJ SDI', rate: .19, cap: 171100 },
  njSui: { label: 'NJ SUI', rate: .425, cap: 44800 },
} as const

export function annualInsurance(gross: number, state: StateCode) {
  const wages = state === 'NJ' ? Math.max(0, gross) : 0
  function contribution({ cap, rate }: { cap: number; rate: number }) {
    return Math.min(wages, cap) * rate / 100
  }
  return {
    njFli: contribution(NJ_INSURANCE.njFli),
    njSdi: contribution(NJ_INSURANCE.njSdi),
    njSui: contribution(NJ_INSURANCE.njSui),
  }
}

export function stateSchedule(code: StateCode, filing: FilingStatus) {
  const rule: StateRule = rules[code]
  return rule[filing] ?? rule.single
}

export function njBand(gross: number, filing: FilingStatus, njAllowances = 0) {
  const table = filing === 'single' ? 'A' : 'B'
  const allowances = Number.isFinite(njAllowances) ? Math.max(0, Math.trunc(njAllowances)) : 0
  const taxable = Math.max(0, gross - allowances * 1000)
  const brackets = njWithholding[table]
  const next = brackets.findIndex(([start]) => taxable <= start)
  const [start, rate, base] = brackets[next < 0 ? brackets.length - 1 : Math.max(0, next - 1)]
  const withholding = base + (taxable - start) * rate / 100
  return { table, allowances, taxable, start, rate, base, withholding }
}
export const STATES = Object.entries(rules).map(([code, rule]) => ({ code: code as StateCode, name: rule.name }))
  .sort((a, b) => a.name.localeCompare(b.name))

export function marginalTax(income: number, brackets: readonly Bracket[]): number {
  return brackets.reduce((tax, [start, rate], index) => {
    const end = brackets[index + 1]?.[0] ?? Infinity
    const taxed = Math.max(0, Math.min(income, end) - start)
    return tax + taxed * rate / 100
  }, 0)
}

export function annualStateTax(gross: number, code: StateCode, filing: FilingStatus, njAllowances = 0): number {
  if (code === 'NJ') return njBand(gross, filing, njAllowances).withholding
  const { brackets, deduction = 0, credit = 0 } = stateSchedule(code, filing)
  const taxable = Math.max(0, gross - deduction)
  if (code === 'OH') {
    const exemption = gross <= 40000 ? 2400 : gross <= 80000 ? 2150 : gross <= 500000 ? 1900 : 0
    const ohioTaxable = Math.max(0, gross - exemption * (filing === 'joint' ? 2 : 1))
    return ohioTaxable <= 26050 ? 0 : 332 + marginalTax(ohioTaxable, brackets)
  }
  if (code === 'AR' && taxable > 94700) {
    const adjustment = Math.max(0, 300 - Math.ceil((taxable - 94700) / 100) * 10)
    return marginalTax(taxable, [[0, 2], [4700, 3.7]]) - adjustment - credit
  }
  if (code === 'SC') {
    const scale = { single: 1, joint: 2, head: 1.5 }[filing]
    const fraction = Math.min(1, Math.max(0, (gross - 40000 * scale) / (55000 * scale)))
    const reduction = Math.floor(deduction * fraction / 10) * 10
    return marginalTax(taxable + reduction, brackets)
  }
  if (code === 'UT') {
    const standard = { single: 16100, joint: 32200, head: 24150 }[filing]
    const phaseout = { single: 18213, joint: 36426, head: 27320 }[filing]
    const deductionCredit = Math.max(0, standard * .06 - Math.max(0, gross - phaseout) * .013)
    return Math.max(0, marginalTax(taxable, brackets) - deductionCredit)
  }

  const surtax = code === 'CA' ? Math.max(0, taxable - 1000000) * .01
    : code === 'MA' ? Math.max(0, taxable - 1083150) * .04 : 0
  const creditPhaseout = code === 'CA'
    ? Math.ceil(Math.max(0, gross - (filing === 'joint' ? 521818 : filing === 'head' ? 391366 : 260909)) / 2500) * (filing === 'joint' ? 12 : 6)
    : 0
  return Math.max(0, marginalTax(taxable, brackets) + surtax - Math.max(0, credit - creditPhaseout))
}
