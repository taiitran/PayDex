import { Pencil } from 'lucide-react'
import { Clock, CoinIcon } from './PixelArt'
import PaySettings from './PaySettings'
import type { Settings } from './PaySettings'
import { frames } from '../lib/hgssFrames'
import { money, percent } from '../lib/paycheckExports'
import type { Stub } from '../lib/paycheckExports'
import { payPeriodBadge } from '../lib/preferences'
import type { Options } from '../lib/preferences'
import { PERIODS } from '../lib/taxEngine'
import PartnerSprite from './PartnerSprite'
import { dexNumber, roster } from '../lib/partners'
import type { Partner, SpriteState } from '../lib/partners'
import { effectiveHourly } from '../lib/workModes'

type Props = {
  stub: Stub
  options: Options
  worked: number
  settings: Settings
  name: string
  selection: string
  select: (label: string) => void
  change: (patch: Partial<Settings>) => void
  cyclePeriod: () => void
  onName: (name: string) => void
  partner: Partner
  spriteState: SpriteState
  openPartner: () => void
}

export default function SkillsScreen({ stub, options, settings, worked, name, onName, selection, select, change, cyclePeriod, partner, spriteState, openPartner }: Props) {
  const ratio = stub.gross ? stub.net / stub.gross : 0
  const rate = money(Number(settings.rate))
  const salary = settings.workMode === 'salary'
  const cycle = settings.workMode === 'bi-weekly' ? 26 : 52
  const hourly = effectiveHourly(stub.gross, worked)
  const species = roster[partner.id].name
  const stats = [
    { label: 'Take-home', value: money(stub.net), memo: `Gross pay less all deductions. ${money(stub.gross)} − ${money(stub.total)} = ${money(stub.net)}.` },
    { label: 'Gross Pay', value: money(stub.gross), memo: `Regular earnings plus overtime before taxes. ${money(stub.regular)} + ${money(stub.overtime)}.` },
    { label: 'Regular', value: money(stub.regular), memo: salary ? 'Annual salary divided by the selected pay periods per year.'
      : `${stub.regularHours.toFixed(2)} regular hours × ${rate} per hour.` },
    { label: 'Overtime', value: money(stub.overtime), memo: salary ? 'Salary Base uses fixed pay.' : settings.overtime
      ? `${stub.overtimeHours.toFixed(2)} hours × ${rate} × 1.5 after ${settings.threshold || 40} paid hours per week.`
      : 'Overtime is off. All paid hours use your regular rate.' },
    { label: 'Total Tax', value: money(stub.total), memo: 'Federal and state withholding, FICA, and any NJ insurance and local tax. See Deductions for each amount.' },
    { label: 'Eff. Rate', value: percent(stub.rate), memo: 'Total deductions ÷ gross pay × 100. The rate is zero when gross pay is zero.' },
    { label: salary ? 'Logged Hrs' : 'Paid Hrs', value: (salary ? worked : stub.paid).toFixed(2), memo: salary
      ? 'Hours entered in the Actual Hours Tracker.'
      : `${settings.manual ? 'Manual override' : 'Logged hours'} per work cycle × ${cycle} ÷ ${PERIODS[options.period].count} pay periods. ${worked.toFixed(2)} hours logged this cycle.` },
    ...(salary ? [{ label: 'Eff. hourly', value: hourly === null ? '—' : money(hourly),
      memo: hourly === null ? 'Log hours to calculate effective hourly pay.' : `${money(stub.gross)} gross for this pay period ÷ ${worked.toFixed(2)} logged hours = ${money(hourly)} per hour.` }] : []),
  ]
  const memos = [...stats, ...stub.lines, { label: 'Partner',
    memo: `${dexNumber(partner.id)} ${species}${partner.shiny && partner.id ? ' ★' : ''} · ${spriteState === 'sleep' ? 'Sleeping' : spriteState === 'overtime' ? 'Overtime sparkle' : 'Active'} · ${worked.toFixed(2)} hrs logged.`,
  }]
  const selected = memos.find(item => item.label === selection) ?? stats[0]
  return (
    <section className="screen skills" aria-label="Skills and paycheck summary">
      <div className="bezel">
        <div className="stats inset" data-salary={salary}>
          {stats.map(({ label, value }, index) =>
            <button key={label} className={index ? 'stat' : 'stat net'} aria-pressed={selected.label === label}
              onPointerEnter={() => select(label)} onFocus={() => select(label)} onClick={() => select(label)}>
              <span>{index ? label : 'HP'}</span>
              {index ? <strong>{value}</strong> : <strong aria-live="polite">
                <span className="sr-only">Net pay </span>{value} <small>/ {money(stub.gross)}</small>
                <span className="gauge"><b>HP</b><i><em style={{ width: `${Math.max(0, ratio * 100)}%`,
                  backgroundColor: ratio >= .75 ? '#38cb72' : ratio >= .6 ? '#f8c335' : '#ed4a45' }}/></i></span>
              </strong>}
            </button>)}
        </div>
        <section className="dialogue ability" id="ability" tabIndex={-1} aria-label="Ability" style={frames[options.frame - 1].style}>
          {/* Measure every message so the touch screen stays put when the memo changes. */}
          {memos.filter(item => item !== selected).map(({ label, memo }) => <div key={label} className="ability-measure" aria-hidden="true">
            <h3><span>Ability</span>{label}</h3><p>{memo}</p>
          </div>)}
          <div className="ability-current" aria-live="polite" aria-atomic="true">
            <h3><span>Ability</span>{selected.label}</h3><p>{selected.memo}</p>
          </div>
        </section>
      </div>
      <div className="stage">
        <div className="banner"><h2>Skills</h2><Clock/></div>
        <div className="nameplate inset">
          <label><CoinIcon/><input aria-label="Job or profile name" value={name} maxLength={20}
            onChange={event => onName(event.target.value)} onBlur={() => onName(name.trim() || 'PAYDAY')}/></label>
          <button className="partner-pencil" aria-label="Choose partner" onClick={openPartner}><Pencil size={13}/></button>
          <div><span>Lv.{Math.floor(worked)}</span>
            <button aria-label={`Pay period, ${PERIODS[options.period].label}${options.periodPreview ? ' estimate' : ''}. Cycle period`}
              onClick={cyclePeriod}>{payPeriodBadge(options)}</button>
          </div>
          {partner.id > 0 && <p className="partner-name">{species}{partner.shiny ? ' ★' : ''}</p>}
        </div>
        <div className="sprite-stage">
          <button className="partner-stage" onClick={openPartner} aria-label={`Open Partner Box, ${species}`}>
            <PartnerSprite {...{ partner }} state={spriteState}/>
          </button>
          <span aria-hidden="true">● ▲ ■ ♥ ★ ◆</span>
        </div>
        <div className="item inset"><h3>Item</h3><PaySettings section="essentials" {...{ settings }} workedHours={worked} onChange={change}/></div>
      </div>
    </section>
  )
}
