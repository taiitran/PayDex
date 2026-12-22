import { annualInsurance, annualStateTax, marginalTax } from './stateTaxes'
import type { Bracket, FilingStatus, StateCode } from './stateTaxes'
import { nonNegative } from './timesheet'

export const FILING_STATUSES = {
  single: 'Single',
  joint: 'Married Filing Jointly',
  head: 'Head of Household',
} as const

export const STANDARD_DEDUCTIONS = { single: 16100, joint: 32200, head: 24150 } as const
export const federalRates = [10, 12, 22, 24, 32, 35, 37]
export const federalSchedules = {
  single: [0, 12400, 50400, 105700, 201775, 256225, 640600],
  joint: [0, 24800, 100800, 211400, 403550, 512450, 768700],
  head: [0, 17700, 67450, 105700, 201750, 256200, 640600],
}

export const PERIODS = {
  weekly: { label: 'Weekly', count: 52 },
  biweekly: { label: 'Bi-Weekly', count: 26 },
  semimonthly: { label: 'Semi-Monthly', count: 24 },
  monthly: { label: 'Monthly', count: 12 },
  annual: { label: 'Annualized', count: 1 },
} as const
export type Period = keyof typeof PERIODS

export function annualFederalTax(gross: number, filing: FilingStatus): number {
  const taxable = Math.max(0, gross - STANDARD_DEDUCTIONS[filing])
  const brackets: Bracket[] = federalSchedules[filing].map((start, index) => [start, federalRates[index]])
  return marginalTax(taxable, brackets)
}

export function annualFica(gross: number, filing: FilingStatus) {
  const wages = nonNegative(gross)
  const threshold = filing === 'joint' ? 250000 : 200000
  return {
    socialSecurity: Math.min(wages, 184500) * .062,
    medicare: wages * .0145,
    additionalMedicare: Math.max(0, wages - threshold) * .009,
  }
}

export type TaxInputs = { weeklyGross: number; annualGross?: number; filing: FilingStatus; state: StateCode; localRate: number; period: Period; njAllowances?: number }

export function annualWages(inputs: TaxInputs) {
  return nonNegative(inputs.annualGross ?? inputs.weeklyGross * 52)
}

export function estimatePaycheck(inputs: TaxInputs) {
  const { filing, state, period } = inputs
  const annualGross = annualWages(inputs)
  const periods = PERIODS[period].count
  const fica = annualFica(annualGross, filing)
  const federal = annualFederalTax(annualGross, filing) / periods
  const stateTax = annualStateTax(annualGross, state, filing, inputs.njAllowances) / periods
  const local = annualGross * Math.min(100, nonNegative(inputs.localRate)) / 100 / periods
  const socialSecurity = fica.socialSecurity / periods
  const medicare = fica.medicare / periods
  const additionalMedicare = fica.additionalMedicare / periods
  const gross = annualGross / periods
  const insurance = annualInsurance(annualGross, state)
  const njFli = insurance.njFli / periods
  const njSdi = insurance.njSdi / periods
  const njSui = insurance.njSui / periods
  const totalTaxes = federal + stateTax + local + socialSecurity + medicare + additionalMedicare + njFli + njSdi + njSui

  return {
    gross, federal, stateTax, local, socialSecurity, medicare, additionalMedicare, njFli, njSdi, njSui, totalTaxes,
    net: gross - totalTaxes,
    effectiveRate: gross > 0 ? totalTaxes / gross * 100 : 0,
  }
}

export type Paycheck = ReturnType<typeof estimatePaycheck>
