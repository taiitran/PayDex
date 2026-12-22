export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
export const ENTRY_MODES = { quick: 'Quick Hours', shift: 'Start / End Time' } as const
export type EntryMode = keyof typeof ENTRY_MODES
export type DayEntry = { hours: string; start: string; end: string; breakMinutes: string }

type DayResult = { hours: number; overnight: boolean; error?: string }

export function parseClock(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

export function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function calculateDay(day: DayEntry, mode: EntryMode): DayResult {
  const invalid = (error: string): DayResult => ({ hours: 0, overnight: false, error })
  if (mode === 'quick') {
    const hours = Number(day.hours)
    if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
      return invalid('Enter hours from 0 to 24.')
    }
    return { hours, overnight: false }
  }

  const breakMinutes = Number(day.breakMinutes)
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) {
    return invalid('Enter a non-negative, whole number of break minutes.')
  }
  if (!day.start && !day.end && breakMinutes === 0) return { hours: 0, overnight: false }

  const start = parseClock(day.start)
  const end = parseClock(day.end)
  if (start === null || end === null) return invalid('Enter both a start and end time.')

  const overnight = end < start
  const duration = end - start + (overnight ? 24 * 60 : 0)
  if (breakMinutes > duration) return invalid('Unpaid break exceeds the shift duration.')
  return { hours: (duration - breakMinutes) / 60, overnight }
}

export function calculateWeek(entries: DayEntry[], mode: EntryMode) {
  const days = entries.map((entry) => calculateDay(entry, mode))
  return {
    days,
    totalHours: days.reduce((total, day) => total + day.hours, 0),
    daysWorked: days.filter((day) => day.hours > 0).length,
  }
}

export function makePreset(preset: 'standard' | 'partTime' | 'clear'): DayEntry[] {
  const workdays = { standard: 5, partTime: 3, clear: 0 }[preset]
  return DAYS.map((_, index) => index < workdays
    ? { hours: '8', start: '09:00', end: '17:30', breakMinutes: '30' }
    : { hours: '', start: '', end: '', breakMinutes: '' })
}

export function splitOvertime(hours: number, threshold: number, enabled: boolean) {
  const paidHours = nonNegative(hours)
  const regularHours = enabled ? Math.min(paidHours, nonNegative(threshold)) : paidHours
  return { regularHours, overtimeHours: paidHours - regularHours }
}

export type PayInputs = {
  hourlyRate: number
  workedHours: number
  manualPaidHours: number | null
  overtimeEnabled: boolean
  overtimeThreshold: number
}

export function calculateWeeklyPay(inputs: PayInputs) {
  const paidHours = nonNegative(inputs.manualPaidHours ?? inputs.workedHours)
  const { regularHours, overtimeHours } = splitOvertime(paidHours, inputs.overtimeThreshold, inputs.overtimeEnabled)
  const rate = nonNegative(inputs.hourlyRate)
  const regularPay = regularHours * rate
  const overtimePay = overtimeHours * rate * 1.5
  return { paidHours, regularHours, overtimeHours, regularPay, overtimePay, grossPay: regularPay + overtimePay }
}
