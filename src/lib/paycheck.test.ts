import { describe, expect, it } from 'vitest'
import { annualInsurance } from './stateTaxes'
import { annualFica, estimatePaycheck, PERIODS } from './taxEngine'
import type { TaxInputs } from './taxEngine'
import { exportRows, makeStub, serializeCsv } from './paycheckExports'
import { calculateWeeklyPay } from './timesheet'

const inputs: TaxInputs = { state: 'NJ', filing: 'single', weeklyGross: 1000, localRate: 0, period: 'weekly' }
const weekly = calculateWeeklyPay({ hourlyRate: 25, workedHours: 40, manualPaidHours: null, overtimeThreshold: 40, overtimeEnabled: true })

describe('NJ worker contributions', () => {
  it.each([
    ['njFli', .0023, 171100, 393.53],
    ['njSdi', .0019, 171100, 325.09],
    ['njSui', .00425, 44800, 190.40],
  ] as const)('applies the %s rate through the annual wage limit', (key, rate, cap, max) => {
    expect(annualInsurance(0, 'NJ')[key]).toBe(0)
    expect(annualInsurance(10000, 'NJ')[key]).toBeCloseTo(10000 * rate, 8)
    expect(annualInsurance(cap - 1, 'NJ')[key]).toBeCloseTo(max - rate, 8)
    expect(annualInsurance(cap, 'NJ')[key]).toBeCloseTo(max, 8)
    expect(annualInsurance(cap + 10000, 'NJ')[key]).toBeCloseTo(max, 8)
  })

  it.each(['TX', 'PA'] as const)('excludes NJ deductions in %s', state => {
    const other = { ...inputs, state }
    const pay = estimatePaycheck(other)
    expect(pay).toMatchObject({ njFli: 0, njSdi: 0, njSui: 0 })
    expect(makeStub(pay, other, weekly).lines.map(line => line.label)).toEqual([
      'Federal W/T', 'FICA Social Security', 'FICA Medicare', `${state} W/T`,
    ])
  })

  it.each(['weekly', 'biweekly', 'monthly', 'annual'] as const)('annualizes before scaling the %s lines', period => {
    const pay = estimatePaycheck({ ...inputs, weeklyGross: 5000, period })
    const count = PERIODS[period].count
    expect(pay.socialSecurity * count).toBeCloseTo(11439)
    expect(pay.njFli * count).toBeCloseTo(393.53)
    expect(pay.njSdi * count).toBeCloseTo(325.09)
    expect(pay.njSui * count).toBeCloseTo(190.4)
    expect(pay.totalTaxes).toBeCloseTo(pay.federal + pay.stateTax + (11439 + 3770 + 540 + 393.53 + 325.09 + 190.4) / count)
    expect(pay.net + pay.totalTaxes).toBeCloseTo(pay.gross)
    expect(pay.effectiveRate).toBeCloseTo(pay.totalTaxes / pay.gross * 100)
  })
})

describe('itemized stub', () => {
  it.each([['single', 200000], ['head', 200000], ['joint', 250000]] as const)(
    'combines Additional Medicare on one Medicare line for %s', (filing, threshold) => {
      expect(annualFica(threshold, filing).additionalMedicare).toBe(0)
      const wages = threshold + 10000
      const high = { ...inputs, filing, period: 'annual' as const, weeklyGross: wages / 52 }
      const pay = estimatePaycheck(high)
      expect(pay.medicare).toBeCloseTo(wages * .0145)
      expect(pay.additionalMedicare).toBeCloseTo(90)
      const stub = makeStub(pay, high, weekly)
      expect(stub.lines.filter(line => line.label.includes('Medicare')).map(line => line.amount)).toEqual([wages * .0145 + 90])
      expect(stub.lines[1].amount).toBe(11439)
    })

  it('reconciles the NJ weekly estimate and omits unconfigured local tax', () => {
    const stub = makeStub(estimatePaycheck(inputs), inputs, weekly)
    expect(stub.lines.map(line => line.amount)).toEqual([78.08, 62, 14.50, 29.37, 2.30, 1.90, 3.66])
    expect(stub).toMatchObject({ gross: 1000, net: 808.19, total: 191.81 })
    expect(stub.rate).toBeCloseTo(19.181)
  })

  it('itemizes a synthetic bi-weekly NJ paycheck and shows the applied rate and allowances', () => {
    const sample: TaxInputs = { ...inputs, weeklyGross: 300, period: 'biweekly', njAllowances: 0 }
    const wages = calculateWeeklyPay({ hourlyRate: 20, workedHours: 15, manualPaidHours: null, overtimeThreshold: 40, overtimeEnabled: true })
    const stub = makeStub(estimatePaycheck(sample), sample, wages)
    expect(stub).toMatchObject({ paid: 30, gross: 600 })
    expect(stub.lines.map(line => line.amount)).toEqual([0, 37.20, 8.70, 9, 1.38, 1.14, 2.55])
    expect(stub.lines[3].memo).toContain('Rate A · 0 allowances')
    expect(stub.lines[3].memo).toContain('$15,600.00')
    const family: TaxInputs = { ...sample, filing: 'joint', njAllowances: 1 }
    const familyStub = makeStub(estimatePaycheck(family), family, wages)
    expect(familyStub.lines[3]).toMatchObject({ amount: 8.42, memo: expect.stringContaining('Rate B · 1 allowance') })
  })

  it('neutralizes spreadsheet formula prefixes and preserves numeric cells', () => {
    expect(serializeCsv([['=1+1', '+test', '-test', '@test', '  =test', '＝test', '\ttest', '-12.50', 'a,"b"']]))
      .toBe(`"Item","Value"\r\n"'=1+1","'+test","'-test","'@test","'  =test","'＝test","'\ttest","-12.50","a,""b"""`)
  })

  it('includes every deduction in the copy and CSV data, including local tax', () => {
    const local = { ...inputs, localRate: 1.25 }
    const stub = makeStub(estimatePaycheck(local), local, weekly)
    const rows = exportRows(stub, local)
    const csv = serializeCsv(rows)
    expect(stub.lines.map(line => line.label)).toEqual(['Federal W/T', 'FICA Social Security', 'FICA Medicare', 'NJ W/T',
      'NJ Family Leave Ins', 'NJ SDI', 'NJ SUI', 'Local Tax'])
    for (const { label, amount } of stub.lines) {
      expect(rows).toContainEqual([`${label} (USD)`, amount.toFixed(2)])
      expect(csv).toContain(`"${label} (USD)","${amount.toFixed(2)}"`)
    }
    expect(csv).toContain('"Net pay (USD)","795.69"')
  })
})
