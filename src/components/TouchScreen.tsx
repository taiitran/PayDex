import { useEffect, useRef, useState } from 'react'
import { AlarmClock, Clock3, ListChecks, Palette, ReceiptText, SlidersHorizontal, Wrench } from 'lucide-react'
import { calculateDay, makePreset } from '../lib/timesheet'
import type { SavedData } from '../lib/preferences'
import { payPeriodBadge, periodLabels } from '../lib/preferences'
import { workPeriod } from '../lib/workModes'
import type { TaxInputs } from '../lib/taxEngine'
import { exportRows, money, percent, serializeCsv } from '../lib/paycheckExports'
import type { Stub } from '../lib/paycheckExports'
import { frames } from '../lib/hgssFrames'
import PaySettings from './PaySettings'
import type { Settings } from './PaySettings'
import Timesheet from './Timesheet'
import type { Week } from './Timesheet'
import { ActionIcon, CoinIcon } from './PixelArt'
import type { StudioTab } from './SettingsStudio'
import type { CustomPreset } from '../lib/presets'
import ShiftStamp from './ShiftStamp'

const pockets = [
  ['Hours', Clock3], ['Shifts', AlarmClock], ['Deductions', ReceiptText], ['Rules', SlidersHorizontal],
] as const
type Pocket = typeof pockets[number][0]
const presets = [
  ['standard', '40h Full', 'calendar'], ['partTime', '24h Part', 'sand'], ['extra', '50h OT', 'bolt'],
] as const
type Preset = typeof presets[number][0] | 'clear'

function presetWeek(preset: Preset) {
  if (preset !== 'extra') return makePreset(preset)
  return makePreset('standard').map(day => day.start ? { ...day, hours: '10', end: '19:30' } : day)
}

type Props = {
  data: SavedData
  weeks: readonly [Week, Week]
  stub: Stub
  inputs: TaxInputs
  selection: string
  select: (value: string) => void
  update: (change: Partial<SavedData>) => void
  change: (patch: Partial<Settings>) => void
  cyclePeriod: () => void
  openStudio: (tab: StudioTab) => void
  openPresets: (create: boolean) => void
  usePreset: (preset: CustomPreset) => void
  disclaimer: string
}

export default function TouchScreen({ data, weeks, stub, inputs, selection, select, update, change, cyclePeriod, openStudio, openPresets, usePreset, disclaimer }: Props) {
  const { mode, settings, options } = data
  const biweekly = settings.workMode === 'bi-weekly'
  const salary = settings.workMode === 'salary'
  const [weekIndex, setWeekIndex] = useState<0 | 1>(0)
  const activeWeek = biweekly ? weekIndex : 0
  const key = activeWeek === 0 ? 'entries' : 'entries2'
  const entries = data[key]
  const week = weeks[activeWeek]
  const [view, setView] = useState<Pocket>(mode === 'shift' ? 'Shifts' : 'Hours')
  const [message, setMessage] = useState('')
  const [resetting, setResetting] = useState(false)
  const tabs = useRef<HTMLDivElement>(null)
  const active = presets.find(([id]) => presetWeek(id).every((entry, index) =>
    !week.days[index].error && calculateDay(entry, mode).hours === week.days[index].hours))?.[0]
  const threshold = settings.overtime && !salary ? Number(settings.threshold || 40) : Infinity
  const hoursView = view === 'Hours' || view === 'Shifts'
  const cycleLabel = biweekly ? '2WK Cycle' : salary ? `${periodLabels[workPeriod(settings)]} Salary` : '1WK Repeating'

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2200)
    return () => clearTimeout(timer)
  }, [message])

  function switchView(next: Pocket) {
    setView(next)
    setResetting(false)
    if (next === 'Hours' || next === 'Shifts') update({ mode: next === 'Hours' ? 'quick' : 'shift' })
  }

  function applyPreset(id: Preset) {
    update({ [key]: presetWeek(id) })
    switchView(mode === 'quick' ? 'Hours' : 'Shifts')
  }

  async function copyStub() {
    try {
      await navigator.clipboard.writeText(rows().map(row => row.join(': ')).join('\n'))
      setMessage('COPIED!')
    } catch {
      setMessage('Clipboard unavailable. Export CSV instead.')
    }
  }

  function rows() {
    return exportRows(stub, inputs, `${disclaimer} Actual withholding varies with payroll elections and year-to-date wages.`,
      salary ? weeks[0].totalHours : undefined)
  }

  function download() {
    const csv = serializeCsv(rows())
    const link = document.createElement('a')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.href = url
    link.download = `paydex-2026-${options.period}.csv`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('CSV exported')
  }

  return (
    <section className="screen touch" id="entry" aria-label="Time entry and actions">
      <div className="bezel pocket">
        <div className="tabs" role="tablist" aria-label="Pockets" ref={tabs}>
          {pockets.map(([key, Icon], i) =>
            <button key={key} role="tab" id={`tab-${key}`} aria-selected={view === key} aria-controls="pocket-panel"
              tabIndex={view === key ? 0 : -1} onClick={() => switchView(key)}
              onKeyDown={event => {
                const next = { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 }[event.key]
                if (next === undefined) return
                event.preventDefault()
                switchView(pockets[next][0])
                tabs.current?.querySelectorAll('button')[next].focus()
              }}>
              <Icon size={21}/>{key}
              {key === 'Rules' && (settings.manual || Number(settings.local) > 0 ||
                (settings.state === 'NJ' && Number(settings.njAllowances) > 0)) && <i aria-label="Custom rules active"/>}
            </button>)}
        </div>
        <div className="inset pocket-panel" id="pocket-panel" role="tabpanel" aria-labelledby={`tab-${view}`}>
          {hoursView && <p className="cycle-label">{cycleLabel}</p>}
          {hoursView && biweekly && <div className="cycle-switch">
            <div role="group" aria-label="Week to edit">
              {([0, 1] as const).map(index => <button className="bag-pill" aria-pressed={activeWeek === index} key={index}
                onClick={() => setWeekIndex(index)}>Week {index + 1} <small>{weeks[index].totalHours.toFixed(2)}h</small></button>)}
            </div>
            <output>2WK TOTAL {Number((weeks[0].totalHours + weeks[1].totalHours).toFixed(2))}h</output>
          </div>}
          {hoursView && salary && <p className="tracker-label">Actual Hours Tracker</p>}
          {view === 'Shifts' && settings.workMode === 'set-shifts' && <ShiftStamp entries={entries} apply={entries => update({ entries })}/>}
          {hoursView && <Timesheet {...{ week, entries, mode, threshold }} edit={(i, patch) =>
            update({ [key]: entries.map((day, j) => i === j ? { ...day, ...patch } : day) })} />}
          {view === 'Rules' && <PaySettings section="rules" settings={settings} workedHours={weeks[0].totalHours}
            secondHours={weeks[1].totalHours} onChange={change}/>}
          {view === 'Deductions' && <div className="deduction-area">
            <div className="deductions" aria-label="Itemized deductions">
            {stub.lines.map(line => {
              const share = stub.gross ? line.amount * 100 / stub.gross : 0
              return <button key={line.label} className="deduction" aria-pressed={selection === line.label} aria-controls="ability"
                onPointerMove={event => {
                  if (event.pointerType !== 'touch' && selection !== line.label) select(line.label)
                }} onFocus={() => select(line.label)} onClick={() => select(line.label)}>
                <span>{line.label}</span><strong>{money(line.amount)}</strong>
                <b className="badge" data-type={line.type}>{line.type}</b>
                <small><i className="blocks"><i style={{ width: `${Math.min(100, share)}%` }}/></i> PP {percent(share)}</small>
              </button>
            })}
            </div>
            <a className="bag-pill ability-link" href="#ability">View Ability</a>
          </div>}
        </div>
        {hoursView && <div className="chips">
          <button onClick={() => applyPreset('standard')}>40h</button>
          <button onClick={() => applyPreset('partTime')}>24h</button>
          <button onClick={() => applyPreset('clear')}>Clear</button>
          <output>{Number(week.totalHours.toFixed(2))} hrs</output>
        </div>}
        {hoursView && <button className="bag-pill save-schedule" onClick={() => openPresets(true)}>Save Current as Preset</button>}
      </div>
      <div className="stage actions">
        <div className="banner"><h2>Battle Moves</h2><button className="bag-pill" onClick={() => openPresets(false)}>Presets</button></div>
        <div className="party">
          {presets.map(([id, title, icon], index) => {
            const pinned = data.presets.find(preset => preset.slot === index + 1)
            return <button key={id} aria-pressed={pinned ? undefined : active === id} onClick={() => pinned ? usePreset(pinned) : applyPreset(id)}>
              <ActionIcon name={icon}/><span>{pinned?.name ?? title}</span>
              {pinned ? <b className="set">PIN</b> : active === id && <b className="set">SET</b>}
            </button>
          })}
          <button onClick={cyclePeriod}><ActionIcon name="clock"/><span>Pay Period</span><b>{payPeriodBadge(options)}</b></button>
          <button onClick={copyStub}><ActionIcon name="copy"/><span>{message === 'COPIED!' ? message : 'Copy Stub'}</span></button>
          <button onClick={download}><ActionIcon name="save"/><span>Export CSV</span></button>
        </div>
        <div className="action-note" role="status">
          {message || (!salary && settings.manual ? 'Manual hours set'
            : weeks.slice(0, biweekly ? 2 : 1).some(item => item.days.some(day => day.error)) ? 'Invalid shifts excluded' : '')}
        </div>
      </div>
      <nav className="dock" aria-label="Screen navigation">
        <button aria-label="Summary and hours" aria-pressed={hoursView} onClick={() => switchView('Hours')}><CoinIcon/></button>
        <button aria-label="Deductions" aria-pressed={view === 'Deductions'} onClick={() => switchView('Deductions')}><ListChecks/></button>
        <button aria-label="PokéGear theme studio" onClick={() => openStudio('skins')}><Palette/></button>
        <button aria-label="Options" onClick={() => openStudio('options')}><Wrench/></button>
        <button className="blue" onClick={() => hoursView ? setResetting(true) : switchView(mode === 'shift' ? 'Shifts' : 'Hours')}>
          {hoursView ? 'Reset' : 'Cancel'}
        </button>
      </nav>
      {resetting && <div className="dialogue reset" style={frames[options.frame - 1].style}
        onKeyDown={event => { if (event.key === 'Escape') setResetting(false) }}>
        Clear both weekly schedules and the paid hours override?
        <div><button className="blue" autoFocus onClick={() => setResetting(false)}>Cancel</button>
        <button className="blue" onClick={() => {
          update({ entries: makePreset('clear'), ...(biweekly && { entries2: makePreset('clear') }),
            settings: { ...settings, manual: false, paid: '0', paid2: '0' } })
          setResetting(false)
        }}>Reset</button></div>
      </div>}
    </section>
  )
}
