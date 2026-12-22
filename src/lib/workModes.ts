import { calculateDay, calculateWeek, calculateWeeklyPay, nonNegative } from './timesheet'
import type { DayEntry, EntryMode } from './timesheet'
import type { Settings } from '../components/PaySettings'
import type { Period } from './taxEngine'

export const workModes = {
  'set-shifts': 'Set Shifts',
  'bi-weekly': 'Bi-Weekly',
  salary: 'Salary',
} as const
export type WorkMode = keyof typeof workModes
export const salaryFrequencies = ['weekly', 'biweekly', 'semimonthly', 'monthly'] as const
export type SalaryFrequency = typeof salaryFrequencies[number]

export function workPeriod(settings: Settings): Period {
  if (settings.workMode === 'salary') return settings.frequency
  return settings.workMode === 'bi-weekly' ? 'biweekly' : 'weekly'
}

export function calculateWork(entries: DayEntry[], entries2: DayEntry[], mode: EntryMode, settings: Settings) {
  const weeks = [calculateWeek(entries, mode), calculateWeek(entries2, mode)] as const
  const biweekly = settings.workMode === 'bi-weekly'
  const salary = settings.workMode === 'salary'
  const cycleWeeks = biweekly ? 2 : 1
  const worked = weeks[0].totalHours + (biweekly ? weeks[1].totalHours : 0)
  const annualSalary = nonNegative(Number(settings.salary))
  const first = calculatePay(weeks[0].totalHours, settings.paid)
  const second = calculatePay(biweekly ? weeks[1].totalHours : 0, biweekly ? settings.paid2 : '0')
  const annualGross = salary ? annualSalary : (first.grossPay + second.grossPay) * (52 / cycleWeeks)
  const overtimeHours = salary ? 0 : first.overtimeHours + second.overtimeHours

  function calculatePay(workedHours: number, override: string) {
    return calculateWeeklyPay({
      workedHours,
      hourlyRate: Number(settings.rate),
      manualPaidHours: settings.manual ? Number(override) : null,
      overtimeEnabled: settings.overtime,
      overtimeThreshold: Number(settings.threshold || '40'),
    })
  }

  // Preserve the existing estimator's weekly equivalent contract.
  const weekly = {
    grossPay: annualGross / 52,
    regularPay: salary ? annualSalary / 52 : (first.regularPay + second.regularPay) / cycleWeeks,
    overtimePay: salary ? 0 : (first.overtimePay + second.overtimePay) / cycleWeeks,
    paidHours: salary ? worked : (first.paidHours + second.paidHours) / cycleWeeks,
    regularHours: salary ? worked : (first.regularHours + second.regularHours) / cycleWeeks,
    overtimeHours: overtimeHours / cycleWeeks,
  }
  return { weeks, worked, weekly, annualGross, overtimeHours }
}

export function effectiveHourly(gross: number, loggedHours: number) {
  return loggedHours > 0 ? gross / loggedHours : null
}

export function stampShift(entries: DayEntry[], selected: number[], shift: Omit<DayEntry, 'hours'>) {
  const result = calculateDay({ ...shift, hours: '' }, 'shift')
  if (result.error) return { error: result.error }
  if (!shift.start || !shift.end) return { error: 'Enter both a start and end time.' }
  if (!selected.length) return { error: 'Choose at least one day.' }
  return { entries: entries.map((entry, index) => selected.includes(index) ? { ...entry, ...shift } : entry) }
}

export function workDisclaimer(mode: WorkMode) {
  if (mode === 'bi-weekly') return '2026 estimates assume 26 bi-weekly periods with these combined hours.'
  if (mode === 'salary') return '2026 estimates use your annual salary. Logged hours are for tracking only.'
  return '2026 estimates assume 52 weeks with this repeating schedule.'
}
