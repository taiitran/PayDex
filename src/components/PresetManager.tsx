import { useState } from 'react'
import { capturePreset, deletePreset, pinPreset, renamePreset, upsertPreset } from '../lib/presets'
import type { CustomPreset } from '../lib/presets'
import type { SavedData } from '../lib/preferences'
import { workModes } from '../lib/workModes'
import { frames } from '../lib/hgssFrames'
import { blip } from '../lib/sound'
import ScreenDialog from './ScreenDialog'

export default function PresetManager({ data, create, update, load, close }: {
  data: SavedData; create: boolean; update: (presets: CustomPreset[]) => void; load: (preset: CustomPreset) => void; close: () => void
}) {
  const [selectedId, setSelectedId] = useState(create ? '' : data.presets[0]?.id ?? '')
  const [name, setName] = useState(create ? '' : data.presets[0]?.name ?? '')
  const [includePay, setIncludePay] = useState(create ? false : Boolean(data.presets[0]?.pay))
  const [confirm, setConfirm] = useState<'overwrite' | 'delete' | null>(null)
  const [message, setMessage] = useState('')
  const selected = data.presets.find(preset => preset.id === selectedId)

  function choose(preset?: CustomPreset) {
    setSelectedId(preset?.id ?? '')
    setName(preset?.name ?? '')
    setIncludePay(Boolean(preset?.pay))
    setConfirm(null)
    setMessage('')
  }

  function save(next: CustomPreset[], message: string) {
    update(next)
    setConfirm(null)
    setMessage(message)
    blip(data.options.sound, 'confirm')
  }

  return <ScreenDialog title="My Saved Schedules" close={close}>
    <div className="bag-tools"><button className="bag-pill" aria-pressed={!selected} onClick={() => choose()}>New Preset</button></div>
    <div className="preset-list" role="group" aria-label="Saved schedules">
      {data.presets.map(preset => <button key={preset.id} className="bag-pill" aria-pressed={preset.id === selectedId}
        onClick={() => choose(preset)}><strong>{preset.name}</strong>
        <small>{workModes[preset.workMode]} · {preset.mode === 'shift' ? 'Shifts' : 'Hours'}{preset.slot ? ` · Slot ${preset.slot}` : ''}</small>
      </button>)}
      {!data.presets.length && <p>No saved schedules yet.</p>}
    </div>
    <form className="dialogue preset-editor" style={frames[data.options.frame - 1].style} onSubmit={event => {
      event.preventDefault()
      if (!name.trim()) return
      if (selected) save(renamePreset(data.presets, selected.id, name), 'Preset renamed.')
      else {
        const preset = capturePreset(data, name, includePay)
        choose(preset)
        save(upsertPreset(data.presets, preset), 'Preset saved.')
      }
    }}>
      <label>Preset name <input autoFocus={create} value={name} required maxLength={40} onChange={event => setName(event.target.value)}/></label>
      <label className="include-pay"><input type="checkbox" checked={includePay}
        onChange={event => setIncludePay(event.target.checked)}/> Also save pay rate / salary &amp; state</label>
      {selected && <label>Battle Moves slot <select value={selected.slot ?? ''} onChange={event => {
        const slot = event.target.value ? Number(event.target.value) : undefined
        save(pinPreset(data.presets, selected.id, slot), slot ? `Pinned to Slot ${slot}.` : 'Preset unpinned.')
      }}>
        <option value="">Unpinned</option>
        {[1, 2, 3].map(slot => <option key={slot} value={slot}>Slot {slot}{data.presets.some(preset => preset.slot === slot && preset.id !== selected.id) ? ' (replace)' : ''}</option>)}
      </select></label>}
      <div className="preset-actions">
        {selected && <button type="button" className="blue" onClick={() => load(selected)}>Load</button>}
        <button className="bag-pill" disabled={!name.trim()}>{selected ? 'Rename' : 'Save Current'}</button>
        {selected && <><button type="button" className="bag-pill" onClick={() => setConfirm('overwrite')}>Overwrite with Current</button>
          <button type="button" className="bag-pill" onClick={() => setConfirm('delete')}>Delete</button></>}
      </div>
      {confirm && selected && <div className="preset-confirm">
        <p>{confirm === 'delete' ? `Delete “${selected.name}”?` : `Replace “${selected.name}” with the current schedule?`}</p>
        <button type="button" className="bag-pill" onClick={() => setConfirm(null)}>Cancel</button>
        <button type="button" className="blue" onClick={() => {
          if (confirm === 'delete') {
            choose()
            save(deletePreset(data.presets, selected.id), 'Preset deleted.')
          } else save(upsertPreset(data.presets, capturePreset(data, selected.name, includePay, selected)), 'Preset overwritten.')
        }}>Confirm</button>
      </div>}
      <p role="status">{message}</p>
    </form>
  </ScreenDialog>
}
