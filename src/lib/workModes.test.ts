import { describe, expect, it } from 'vitest'
import { loadData } from './preferences'
import { calculateWork, effectiveHourly, stampShift } from './workModes'
import { calculateWeek, makePreset } from './timesheet'
import { estimatePaycheck } from './taxEngine'
import { makeStub } from './paycheckExports'

const initial = loadData({ getItem: () => null })

describe('bi-weekly variable pay', () => {
  const first = makePreset('standard').map(day => day.hours ? { ...day, hours: '9' } : day)
  const second = makePreset('partTime').map((day, index) => index === 2 ? { ...day, hours: '4' } : day)

  it('splits overtime by week and annualizes the combined gross 26 times', () => {
    const settings = { ...initial.settings, workMode: 'bi-weekly' as const, rate: '20' }
    const work = calculateWork(first, second, 'quick', settings)
    expect(work.weeks.map(week => week.totalHours)).toEqual([45, 20])
    expect(work.worked).toBe(65)
    expect(work.overtimeHours).toBe(5)
    expect(work.annualGross).toBe(1350 * 26)
    for (const [period, gross, regularHours, overtimeHours] of [
      ['weekly', 675, 30, 2.5],
      ['biweekly', 1350, 60, 5],
      ['monthly', 2925, 130, 5 * 26 / 12],
      ['annual', 35100, 1560, 130],
    ] as const) {
      const inputs = { weeklyGross: work.weekly.grossPay, annualGross: work.annualGross,
        filing: 'single', state: 'NJ', period, localRate: 1 } as const
      const pay = estimatePaycheck(inputs)
      const stub = makeStub(pay, inputs, work.weekly)
      expect(stub.gross).toBe(gross)
      expect(stub.regularHours).toBeCloseTo(regularHours)
      expect(stub.overtimeHours).toBeCloseTo(overtimeHours)
      expect(stub.lines).toHaveLength(8)
    }
  })

  it('uses each week’s manual paid hours before splitting', () => {
    const work = calculateWork(first, second, 'quick', {
      ...initial.settings, workMode: 'bi-weekly', manual: true, paid: '30', paid2: '44',
    })
    expect(work.weekly.paidHours * 2).toBe(74)
    expect(work.worked).toBe(65)
    expect(work.overtimeHours).toBe(4)
  })
})

describe('stamp shift', () => {
  const entries = makePreset('clear')
  const overnight = { start: '22:00', end: '06:00', breakMinutes: '30' }

  it('stamps selected days and computes their overnight hours', () => {
    const stamped = stampShift(entries, [0, 2, 5], overnight).entries!
    expect(stamped[0]).toMatchObject(overnight)
    expect(stamped[1]).toEqual(entries[1])
    expect(entries[0].start).toBe('')
    expect(calculateWeek(stamped, 'shift').totalHours).toBe(22.5)
  })

  it('validates missing times and invalid breaks before changing days', () => {
    expect(stampShift(entries, [0], { ...overnight, breakMinutes: '481' }).error).toMatch(/exceeds/)
    expect(stampShift(entries, [0], { ...overnight, breakMinutes: '-1' }).error).toMatch(/non-negative/)
    expect(stampShift(entries, [0], { ...overnight, end: '' }).error).toMatch(/start and end/)
    expect(stampShift(entries, [], overnight).error).toMatch(/day/)
  })
})

describe('salary pay', () => {
  it.each([['weekly', 52], ['biweekly', 26], ['semimonthly', 24], ['monthly', 12]] as const)(
    'uses %s frequency (%s checks per year)', (period, count) => {
      const work = calculateWork(initial.entries, initial.entries2, 'quick',
        { ...initial.settings, workMode: 'salary', salary: '62400', manual: true, paid: '90' })
      const inputs = { weeklyGross: work.weekly.grossPay, annualGross: work.annualGross,
        filing: 'single', state: 'NJ', period, localRate: 0 } as const
      const stub = makeStub(estimatePaycheck(inputs), inputs, work.weekly)
      expect(stub.gross).toBe(62400 / count)
      expect(stub.overtime).toBe(0)
      expect(work.worked).toBe(40)
      expect(effectiveHourly(stub.gross, work.worked)).toBe(62400 / count / 40)
      expect(effectiveHourly(stub.gross, 0)).toBeNull()
    })
})
