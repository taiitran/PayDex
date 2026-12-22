import { DAYS } from '../lib/timesheet'
import type { calculateWeek, DayEntry, EntryMode } from '../lib/timesheet'

export type Week = ReturnType<typeof calculateWeek>
type Props = {
  entries: DayEntry[]
  week: Week
  mode: EntryMode
  threshold: number
  edit: (index: number, change: Partial<DayEntry>) => void
}

export default function Timesheet({ entries, week, mode, threshold, edit }: Props) {
  const quick = mode === 'quick'
  return (
    <div className={quick ? 'quick' : 'shifts'}>
      {!quick && <div className="shift-line shift-head"><span>Day</span><span>Start</span><span>End</span><span>Break<br/>(min)</span><span>Hrs</span></div>}
      {DAYS.map((day, index) => {
        const entry = entries[index]
        const { hours, error, overnight } = week.days[index]
        const validation = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `error-${index}` : undefined }
        const overtime = hours > 0 && week.days.slice(0, index + 1).reduce((sum, item) => sum + item.hours, 0) > threshold
        return <div className="move" key={day}>
          <div className={quick ? 'hour-line' : 'shift-line'}>
            <b className="badge" data-day={index}>{day.slice(0, 3)}</b>
            {quick ? <>
              <input {...validation} type="number" min="0" max="24" step="any" inputMode="decimal" value={entry.hours} placeholder="0"
                aria-label={`${day} hours`} onFocus={event => event.target.select()} onChange={event => edit(index, { hours: event.target.value })}/>
              <span className="readout" data-ot={overtime}><b>PP</b> {error ? '—' : hours.toFixed(1)}/8h</span>
            </> : <>
              <input {...validation} type="time" aria-label={`${day} start time`} value={entry.start} onChange={event => edit(index, { start: event.target.value })}/>
              <input {...validation} type="time" aria-label={`${day} end time`} value={entry.end} onChange={event => edit(index, { end: event.target.value })}/>
              <input {...validation} type="number" aria-label={`${day} unpaid break minutes`} min="0" step="1" inputMode="numeric"
                value={entry.breakMinutes} placeholder="0" onChange={event => edit(index, { breakMinutes: event.target.value })}/>
              <strong>{error ? '—' : Number(hours.toFixed(2))}</strong>
            </>}
          </div>
          {error && <p className="error" role="alert" id={`error-${index}`}>{error}</p>}
          {overnight && <small>Ends the next day</small>}
        </div>
      })}
    </div>
  )
}
