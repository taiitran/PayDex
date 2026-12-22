import { FILING_STATUSES, PERIODS, STANDARD_DEDUCTIONS, annualFederalTax, annualWages, federalRates, federalSchedules } from './taxEngine'
import type { Paycheck, TaxInputs } from './taxEngine'
import type { calculateWeeklyPay } from './timesheet'
import { NJ_INSURANCE, njBand, stateSchedule } from './stateTaxes'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (amount: number) => usd.format(amount)
export const percent = (amount: number) => `${Number(amount.toFixed(3))}%`
const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
export const DISCLAIMER = '2026 estimate based on 52 identical weeks. Actual withholding varies with payroll elections and year-to-date wages.'

function stateMemo(inputs: TaxInputs, periods: number, annualTax: number) {
  const { state, filing } = inputs
  const wages = annualWages(inputs)
  if (state === 'NJ') {
    const { table, allowances, taxable, start, rate, base } = njBand(wages, filing, inputs.njAllowances)
    return `NJ-WT Rate ${table} · ${allowances} ${allowances === 1 ? 'allowance' : 'allowances'} × $1,000. Annual taxable: ${money(taxable)}. (${money(base)} + ${rate}% × ${money(taxable - start)} above ${money(start)}) ÷ ${periods} pay periods. No wage cap.`
  }
  const { brackets, deduction = 0 } = stateSchedule(state, filing)
  const rates = brackets.map(([, rate]) => rate)
  if (rates.length === 1 && !rates[0]) return `${state} has no state income tax on wages. Withholding is $0.`
  if (state === 'AR' && wages - deduction > 94700) rates.splice(0, rates.length, 2, 3.7)
  const surtax = state === 'CA' && wages - deduction > 1000000 ? ' + 1% surtax'
    : state === 'MA' && wages - deduction > 1083150 ? ' + 4% surtax' : ''
  return `${state} rates ${rates.join('/')}%${surtax}. Annual tax after adjustments ${money(annualTax)} ÷ ${periods}.`
}

function federalMemo(inputs: TaxInputs, count: number) {
  const { filing } = inputs
  const deduction = STANDARD_DEDUCTIONS[filing]
  const taxable = Math.max(0, annualWages(inputs) - deduction)
  if (!taxable) return `Annual wages are within the ${money(deduction)} standard deduction. No federal tax.`
  const starts = federalSchedules[filing]
  const index = starts.filter(start => taxable > start).length - 1
  const base = annualFederalTax(deduction + starts[index], filing)
  return `After ${money(deduction)} deduction, (${money(base)} + ${federalRates[index]}% × ${money(taxable - starts[index])}) ÷ ${count}. No cap.`
}

export function taxLines(pay: Paycheck, inputs: TaxInputs) {
  const { state, filing, localRate, period } = inputs
  const count = PERIODS[period].count
  const lines = [
    { label: 'Federal W/T', type: 'FED', amount: pay.federal,
      memo: federalMemo(inputs, count) },
    { label: 'FICA Social Security', type: 'FICA', amount: pay.socialSecurity,
      memo: '6.20% of wages up to $184,500. Maximum $11,439.00/yr.' },
    { label: 'FICA Medicare', type: 'FICA', amount: pay.medicare + pay.additionalMedicare,
      memo: `1.45% of all wages plus 0.90% above $${filing === 'joint' ? '250,000' : '200,000'} annually. No cap.` },
    { label: `${state} W/T`, type: 'STATE', amount: pay.stateTax, memo: stateMemo(inputs, count, pay.stateTax * count) },
  ]
  if (state === 'NJ') {
    for (const key of ['njFli', 'njSdi', 'njSui'] as const) {
      const { label, rate, cap } = NJ_INSURANCE[key]
      const name = { njFli: 'Family leave', njSdi: 'Temporary disability', njSui: 'Unemployment + WF' }[key]
      lines.push({ label, type: 'NJ INS', amount: pay[key],
        memo: `${name} · ${rate}% up to $${cap.toLocaleString('en-US')}. Maximum ${money(cap * rate / 100)}/yr.` })
    }
  }
  if (localRate > 0) lines.push({ label: 'Local Tax', type: 'LOCAL', amount: pay.local,
    memo: `${Math.min(localRate, 100)}% × gross pay. No annual cap.` })
  return lines.map(line => ({ ...line, amount: cents(line.amount) }))
}

// Round once per displayed line so the stub and both exports reconcile to the cent.
export function makeStub(pay: Paycheck, inputs: TaxInputs, weekly: ReturnType<typeof calculateWeeklyPay>) {
  const factor = 52 / PERIODS[inputs.period].count
  const lines = taxLines(pay, inputs)
  const gross = cents(pay.gross)
  const regular = weekly.overtimePay > 0 ? cents(weekly.regularPay * factor) : gross
  const total = cents(lines.reduce((sum, line) => sum + line.amount, 0))
  return {
    lines, gross, regular, overtime: cents(gross - regular), total, net: cents(gross - total),
    rate: gross ? total / gross * 100 : 0, paid: weekly.paidHours * factor,
    regularHours: weekly.regularHours * factor, overtimeHours: weekly.overtimeHours * factor,
  }
}

export type Stub = ReturnType<typeof makeStub>

export function exportRows(stub: Stub, settings: TaxInputs, disclaimer = DISCLAIMER, loggedHours?: number) {
  return [
    ['Tax year', '2026'],
    ['Pay period', PERIODS[settings.period].label],
    ['Filing status', FILING_STATUSES[settings.filing]],
    ['State', settings.state],
    [loggedHours === undefined ? 'Paid hours' : 'Logged hours', (loggedHours ?? stub.paid).toFixed(2)],
    ['Regular pay (USD)', stub.regular.toFixed(2)],
    ['Overtime pay (USD)', stub.overtime.toFixed(2)],
    ['Gross pay (USD)', stub.gross.toFixed(2)],
    ...stub.lines.map(({ label, amount }) => [`${label} (USD)`, amount.toFixed(2)]),
    ['Total taxes (USD)', stub.total.toFixed(2)],
    ['Effective tax rate', percent(stub.rate)],
    ['Net pay (USD)', stub.net.toFixed(2)],
    ['Estimation note', disclaimer],
  ]
}

export function serializeCsv(rows: string[][]): string {
  return [['Item', 'Value'], ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')
}

function csvCell(cell: string) {
  const literalNumber = /^-\d+(?:\.\d+)?%?$/.test(cell) && !/\s/.test(cell)
  const formulaPrefix = /^[\t\r\n]/.test(cell) || /^[=+\-@＝＋－＠]/u.test(cell.trimStart())
  const value = formulaPrefix && !literalNumber ? "'" + cell : cell
  return `"${value.replaceAll('"', '""')}"`
}
