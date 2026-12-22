import { ChevronDown } from 'lucide-react'
import { STATES } from '../lib/stateTaxes'
import type { FilingStatus, StateCode } from '../lib/stateTaxes'
import { FILING_STATUSES, PERIODS } from '../lib/taxEngine'
import { salaryFrequencies, workModes } from '../lib/workModes'
import type { SalaryFrequency, WorkMode } from '../lib/workModes'

export type Settings = {
  rate: string
  manual: boolean
  paid: string
  paid2: string
  workMode: WorkMode
  salary: string
  frequency: SalaryFrequency
  overtime: boolean
  threshold: string
  filing: FilingStatus
  state: StateCode
  local: string
  njAllowances: string
}

type Props = {
  section: 'essentials' | 'rules'
  settings: Settings
  workedHours: number
  secondHours?: number
  onChange: (patch: Partial<Settings>) => void
}

export default function PaySettings({ section, settings, workedHours, secondHours = 0, onChange }: Props) {
  const salary = settings.workMode === 'salary'
  const biweekly = settings.workMode === 'bi-weekly'
  const numericField = (key: 'rate' | 'salary' | 'paid' | 'paid2' | 'threshold' | 'local' | 'njAllowances', label: string, unit?: string, max?: number) => {
    const value = settings[key]
    const whole = key === 'njAllowances'
    const invalid = Number(value) < 0 || (max !== undefined && Number(value) > max) || (whole && !Number.isSafeInteger(Number(value)))
    const errorId = `settings-${key}-error`
    return (
      <label className="field">
        <span className="field-label">{label}</span>
        <span className={`unit-input ${unit === '$' ? 'unit-prefix' : ''}`}>
          <input type="number" min="0" max={max} step={whole ? 1 : 'any'} inputMode={whole ? 'numeric' : 'decimal'} value={value} placeholder={key === 'threshold' ? '40' : '0'}
            aria-label={label} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => onChange({ [key]: event.target.value })} />
          {unit && <span aria-hidden="true">{unit}</span>}
        </span>
        {invalid && <span className="field-error" role="alert" id={errorId}>
          {whole ? 'Enter a whole number of 0 or more.' : max === undefined ? 'Enter a non-negative value.' : `Enter a value from 0 to ${max}.`}
        </span>}
      </label>
    )
  }

  if (section === 'essentials') {
    return (
      <div className="essentials">
        {salary ? numericField('salary', 'Annual salary', '$') : numericField('rate', 'Hourly rate', '$')}
        <label className="field"><span className="field-label">Work mode</span>
          <span className="select-field">
            <span aria-hidden="true">{workModes[settings.workMode]}<ChevronDown size={14}/></span>
            <select aria-label="Work mode" value={settings.workMode} onChange={event => onChange({ workMode: event.target.value as WorkMode })}>
              {Object.entries(workModes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </span>
        </label>
        {salary && <label className="field"><span className="field-label">Pay frequency</span>
          <span className="select-field">
            <span aria-hidden="true">{PERIODS[settings.frequency].label} / {PERIODS[settings.frequency].count}<ChevronDown size={14}/></span>
            <select aria-label="Pay frequency" value={settings.frequency} onChange={event => onChange({ frequency: event.target.value as SalaryFrequency })}>
              {salaryFrequencies.map(value => <option key={value} value={value}>{PERIODS[value].label} / {PERIODS[value].count}</option>)}
            </select>
          </span>
        </label>}
        <label className="field"><span className="field-label">State</span>
          <span className="select-field">
            <span aria-hidden="true">{STATES.find(state => state.code === settings.state)?.name}<ChevronDown size={14}/></span>
            <select aria-label="State" value={settings.state} onChange={(event) => onChange({ state: event.target.value as StateCode })}>
              {STATES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </select>
          </span>
        </label>
        <label className="field"><span className="field-label">Filing status</span>
          <span className="select-field">
            <span aria-hidden="true">{FILING_STATUSES[settings.filing]}<ChevronDown size={14}/></span>
            <select aria-label="Filing status" value={settings.filing} onChange={(event) => onChange({ filing: event.target.value as FilingStatus })}>
              {Object.entries(FILING_STATUSES).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </span>
        </label>
      </div>
    )
  }

  return (
    <div className="rules-list">
      {salary ? <p className="rule-hint">Salary uses fixed gross pay. Actual hours are tracked separately.</p> : <>
      <div className="rule-row">
        <label className="switch-label">
          <input role="switch" type="checkbox" checked={settings.overtime} onChange={(event) => onChange({ overtime: event.target.checked })} />
          <span className="switch" aria-hidden="true" />1.5× overtime
        </label>
        {settings.overtime && numericField('threshold', 'Weekly threshold', 'hrs')}
      </div>
      <div className="rule-row">
        <label className="switch-label">
          <input role="switch" type="checkbox" checked={settings.manual}
            onChange={(event) => onChange({ manual: event.target.checked, ...(event.target.checked ? { paid: String(workedHours), paid2: String(secondHours) } : {}) })} />
          <span className="switch" aria-hidden="true" />Manual paid hours override
          {settings.manual && <b className="set">1 SET</b>}
        </label>
        {settings.manual ? <>
          {numericField('paid', biweekly ? 'Week 1 paid hours' : 'Weekly paid hours', 'hrs')}
          {biweekly && numericField('paid2', 'Week 2 paid hours', 'hrs')}
        </> : <span className="rule-hint">{(workedHours + (biweekly ? secondHours : 0)).toFixed(2)} hrs from timesheet</span>}
      </div>
      </>}
      <div className="rule-row rule-local">
        {numericField('local', 'Local / city tax', '%', 100)}
      </div>
      {settings.state === 'NJ' && <div className="rule-row">
        {numericField('njAllowances', 'NJ-W4 Allowances')}
        <span className="rule-hint">$1,000 off annual NJ taxable wages per allowance.</span>
      </div>}
    </div>
  )
}
