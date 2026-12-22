import { describe, expect, it } from 'vitest'
import { annualFederalTax, annualFica, estimatePaycheck, STANDARD_DEDUCTIONS } from './taxEngine'
import type { TaxInputs } from './taxEngine'
import { annualStateTax, STATES } from './stateTaxes'

describe('2026 federal tax', () => {
  it.each([
    ['single', 16100, [12400, 50400, 105700, 201775, 256225, 640600]],
    ['joint', 32200, [24800, 100800, 211400, 403550, 512450, 768700]],
    ['head', 24150, [17700, 67450, 105700, 201750, 256200, 640600]],
  ] as const)('applies the %s deduction and each marginal rate', (filing, deduction, thresholds) => {
    expect(STANDARD_DEDUCTIONS[filing]).toBe(deduction)
    expect(annualFederalTax(deduction, filing)).toBe(0)
    expect(annualFederalTax(deduction + thresholds[0], filing)).toBeCloseTo(thresholds[0] * .10)
    const higherRates = [.12, .22, .24, .32, .35, .37]
    for (const [index, threshold] of thresholds.entries()) {
      const gross = threshold + deduction
      expect(annualFederalTax(gross + 100, filing) - annualFederalTax(gross, filing)).toBeCloseTo(100 * higherRates[index])
    }
  })

  it('caps Social Security wages at $184,500 and leaves Medicare uncapped', () => {
    expect(annualFica(184499, 'single').socialSecurity).toBeCloseTo(11438.938)
    expect(annualFica(184500, 'single').socialSecurity).toBeCloseTo(11439)
    const aboveCap = annualFica(300000, 'single')
    expect(aboveCap.socialSecurity).toBeCloseTo(11439)
    expect(aboveCap.medicare).toBeCloseTo(4350)
    expect(aboveCap.additionalMedicare).toBeCloseTo(900)
  })

  it('applies the filing status threshold to Additional Medicare', () => {
    expect(annualFica(200000, 'head').additionalMedicare).toBe(0)
    expect(annualFica(210000, 'head').additionalMedicare).toBeCloseTo(90)
    expect(annualFica(250000, 'joint').additionalMedicare).toBe(0)
    expect(annualFica(260000, 'joint').additionalMedicare).toBeCloseTo(90)
  })
})

describe('2026 state and local estimates', () => {
  it('covers all states and DC with finite results', () => {
    expect(new Set(STATES.map(({ code }) => code)).size).toBe(51)
    for (const { code } of STATES) {
      expect(annualStateTax(0, code, 'single')).toBe(0)
      expect(Number.isFinite(annualStateTax(100000, code, 'head'))).toBe(true)
    }
    expect(annualStateTax(50000, 'DC', 'single')).toBeCloseTo(1834)
  })

  it('uses zero wage tax in Texas and a 3.07% flat rate in Pennsylvania', () => {
    expect(annualStateTax(100000, 'TX', 'single')).toBe(0)
    expect(annualStateTax(100000, 'PA', 'joint')).toBeCloseTo(3070)
  })

  it.each([
    ['single', [[0, 0, 1.5], [20000, 300, 2], [35000, 600, 3.9], [40000, 795, 6.1],
      [75000, 2930, 7], [500000, 32680, 9.9], [1000000, 82180, 11.8]]],
    ['joint', [[0, 0, 1.5], [20000, 300, 2], [50000, 900, 2.7], [70000, 1440, 3.9],
      [80000, 1830, 6.1], [150000, 6100, 7], [500000, 30600, 9.9], [1000000, 80100, 11.8]]],
  ] as const)('applies each NJ-WT annual bracket for %s', (filing, brackets) => {
    for (const [start, base, rate] of brackets) {
      expect(annualStateTax(start, 'NJ', filing)).toBeCloseTo(base)
      expect(annualStateTax(start + 1000, 'NJ', filing)).toBeCloseTo(base + 10 * rate)
    }
  })

  it('applies Rate B for head of household and subtracts only elected NJ-W4 allowances', () => {
    expect(annualStateTax(52000, 'NJ', 'head', 0)).toBeCloseTo(954)
    expect(annualStateTax(52000, 'NJ', 'head', 1)).toBeCloseTo(927)
    expect(annualStateTax(52000, 'NJ', 'head', 3)).toBeCloseTo(880)
    expect(annualStateTax(900, 'NJ', 'single', 1)).toBe(0)
    expect(annualStateTax(10000, 'NJ', 'single')).toBeCloseTo(150)
    expect(annualStateTax(100000, 'PA', 'single', 20)).toBeCloseTo(3070)
  })

  it('applies California’s 2026 brackets, standard deductions, and surtax', () => {
    expect(annualStateTax(45900, 'CA', 'single')).toBeCloseTo(784.30)
    expect(annualStateTax(91800, 'CA', 'joint')).toBeCloseTo(1568.60)
    expect(annualStateTax(1006000, 'CA', 'single') - annualStateTax(1005900, 'CA', 'single')).toBeCloseTo(13.3)
  })

  const base: TaxInputs = { weeklyGross: 1000, filing: 'single', state: 'TX', localRate: 2, period: 'weekly' }
  it('applies the local rate to gross and scales the annual result to the selected period', () => {
    const weekly = estimatePaycheck(base)
    expect(weekly.local).toBe(20)
    expect(weekly.net + weekly.totalTaxes).toBeCloseTo(weekly.gross)
    expect(weekly.effectiveRate).toBeCloseTo(weekly.totalTaxes / weekly.gross * 100)
    expect(estimatePaycheck({ ...base, period: 'biweekly' }).net).toBeCloseTo(weekly.net * 2)
    expect(estimatePaycheck({ ...base, period: 'monthly' }).net).toBeCloseTo(weekly.net * 52 / 12)
    expect(estimatePaycheck({ ...base, period: 'annual' }).local).toBe(1040)
  })

  it('returns zero in every paycheck field when no wages are paid', () => {
    expect(Object.values(estimatePaycheck({ ...base, weeklyGross: 0 })).every((value) => value === 0)).toBe(true)
  })
})
