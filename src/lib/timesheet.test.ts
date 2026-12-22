import { describe, expect, it } from 'vitest'
import { calculateDay, calculateWeek, calculateWeeklyPay, makePreset, parseClock, splitOvertime } from './timesheet'

const shift = { hours: '', start: '22:00', end: '06:00', breakMinutes: '30' }

describe('timesheet', () => {
  it('parses valid clock values and rejects malformed times', () => {
    expect(parseClock('00:00')).toBe(0)
    expect(parseClock('23:59')).toBe(1439)
    expect(parseClock('24:00')).toBeNull()
    expect(parseClock('08:60')).toBeNull()
  })

  it('handles an overnight shift and deducts the unpaid break', () => {
    expect(calculateDay(shift, 'shift')).toEqual({ hours: 7.5, overnight: true })
    expect(calculateDay({ ...shift, end: '00:00' }, 'shift').hours).toBe(1.5)
  })

  it('rejects excessive, negative, and fractional breaks', () => {
    expect(calculateDay({ ...shift, breakMinutes: '481' }, 'shift')).toMatchObject({ hours: 0, error: 'Unpaid break exceeds the shift duration.' })
    for (const breakMinutes of ['-5', '2.5']) {
      expect(calculateDay({ ...shift, breakMinutes }, 'shift').error).toMatch(/non-negative, whole/)
    }
    expect(calculateDay({ ...shift, breakMinutes: '480' }, 'shift').hours).toBe(0)
  })

  it('validates negative hours and incomplete shifts', () => {
    expect(calculateDay({ ...shift, hours: '-1' }, 'quick').error).toBeDefined()
    expect(calculateDay({ ...shift, start: '' }, 'shift').error).toBeDefined()
  })

  it.each(['quick', 'shift'] as const)('totals the presets in %s mode', (mode) => {
    expect(calculateWeek(makePreset('standard'), mode)).toMatchObject({ totalHours: 40, daysWorked: 5 })
    expect(calculateWeek(makePreset('partTime'), mode)).toMatchObject({ totalHours: 24, daysWorked: 3 })
    expect(calculateWeek(makePreset('clear'), mode)).toMatchObject({ totalHours: 0, daysWorked: 0 })
  })

  it('excludes invalid days from weekly totals', () => {
    const entries = makePreset('clear')
    entries[0] = shift
    entries[1] = { ...shift, breakMinutes: '481' }
    expect(calculateWeek(entries, 'shift')).toMatchObject({ totalHours: 7.5, daysWorked: 1 })
  })
})

describe('weekly pay', () => {
  const input = { hourlyRate: 25, workedHours: 46, manualPaidHours: null, overtimeEnabled: true, overtimeThreshold: 40 }

  it('splits pay at an editable threshold and applies the 1.5× rate', () => {
    expect(splitOvertime(46, 38, true)).toEqual({ regularHours: 38, overtimeHours: 8 })
    expect(splitOvertime(40, 40, true)).toEqual({ regularHours: 40, overtimeHours: 0 })
    expect(calculateWeeklyPay(input)).toMatchObject({ regularPay: 1000, overtimePay: 225, grossPay: 1225 })
    expect(calculateWeeklyPay({ ...input, overtimeEnabled: false }).grossPay).toBe(1150)
  })

  it('uses a manual override, including an explicit zero', () => {
    expect(calculateWeeklyPay({ ...input, manualPaidHours: 39 })).toMatchObject({ paidHours: 39, overtimeHours: 0, grossPay: 975 })
    expect(calculateWeeklyPay({ ...input, workedHours: 0, manualPaidHours: 42 })).toMatchObject({ paidHours: 42, overtimeHours: 2, grossPay: 1075 })
    expect(calculateWeeklyPay({ ...input, manualPaidHours: 0 }).grossPay).toBe(0)
  })
})
