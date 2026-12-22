import { useState } from 'react'
import { DAYS } from '../lib/timesheet'
import type { DayEntry } from '../lib/timesheet'
import { stampShift } from '../lib/workModes'

export default function ShiftStamp({ entries, apply }: { entries: DayEntry[]; apply: (value: DayEntry[]) => void }) {
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('17:30')
  const [breakMinutes, setBreak] = useState('30')
  const [days, setDays] = useState([0, 1, 2, 3, 4])
  const [feedback, setFeedback] = useState('')
  const [invalid, setInvalid] = useState(false)

  function stamp() {
    const result = stampShift(entries, days, { start, end, breakMinutes })
    setInvalid(Boolean(result.error))
    if (result.entries) apply(result.entries)
    setFeedback(result.error ?? `Shift applied to ${days.length} ${days.length === 1 ? 'day' : 'days'}.`)
  }

  return <details className="shift-stamp">
    <summary>Stamp Shift</summary>
    <div className="stamp-times">
      <label>Start<input aria-label="Stamp start" type="time" value={start} onChange={event => setStart(event.target.value)}/></label>
      <label>End<input aria-label="Stamp end" type="time" value={end} onChange={event => setEnd(event.target.value)}/></label>
      <label>Break (min)<input aria-label="Stamp break minutes" type="number" min="0" value={breakMinutes} onChange={event => setBreak(event.target.value)}/></label>
    </div>
    <div className="stamp-days" role="group" aria-label="Days to stamp">
      {DAYS.map((day, index) => <button key={day} type="button" className="bag-pill" aria-label={day} aria-pressed={days.includes(index)}
        onClick={() => setDays(current => current.includes(index) ? current.filter(value => value !== index) : [...current, index])}>{day[0]}</button>)}
    </div>
    <button className="bag-pill" onClick={stamp}>Apply</button>
    <p className={invalid ? 'error' : 'stamp-feedback'} role={invalid ? 'alert' : 'status'}>{feedback}</p>
  </details>
}
