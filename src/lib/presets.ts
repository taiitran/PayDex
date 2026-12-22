import type { DayEntry, EntryMode } from './timesheet'
import { makePreset } from './timesheet'
import { salaryFrequencies, workModes, workPeriod } from './workModes'
import type { WorkMode } from './workModes'
import type { Settings } from '../components/PaySettings'
import type { SavedData } from './preferences'
import { STATES } from './stateTaxes'

type PayDetails = Pick<Settings, 'rate' | 'salary' | 'state' | 'frequency'>
export type CustomPreset = {
  id: string
  name: string
  workMode: WorkMode
  mode: EntryMode
  entries: DayEntry[]
  entries2?: DayEntry[]
  pay?: PayDetails
  slot?: number
}

export function isWeek(value: unknown): value is DayEntry[] {
  return Array.isArray(value) && value.length === 7 && value.every(day =>
    day && ['hours', 'start', 'end', 'breakMinutes'].every(key => typeof day[key] === 'string'))
}

export function readPresets(value: unknown): CustomPreset[] {
  if (!Array.isArray(value)) return []
  const usedIds = new Set<string>()
  const usedSlots = new Set<number>()
  const presets: CustomPreset[] = []
  for (const preset of value) {
    if (!preset || typeof preset.id !== 'string' || usedIds.has(preset.id) || typeof preset.name !== 'string' ||
        !preset.name.trim() || typeof preset.workMode !== 'string' || !Object.hasOwn(workModes, preset.workMode) ||
        !['shift', 'quick'].includes(preset.mode) || !isWeek(preset.entries)) continue
    const { id, name, workMode, mode, entries, entries2, pay, slot } = preset
    const clean: CustomPreset = { id, name: name.trim().slice(0, 40), workMode, mode, entries }
    if (workMode === 'bi-weekly') clean.entries2 = isWeek(entries2) ? entries2 : makePreset('clear')
    if (pay && STATES.some(state => state.code === pay.state) && salaryFrequencies.includes(pay.frequency) &&
        ['rate', 'salary'].every(key => typeof pay[key] === 'string' && Number.isFinite(Number(pay[key])))) {
      clean.pay = { rate: pay.rate, salary: pay.salary, state: pay.state, frequency: pay.frequency }
    }
    if ([1, 2, 3].includes(slot) && !usedSlots.has(slot)) {
      clean.slot = slot
      usedSlots.add(slot)
    }
    usedIds.add(id)
    presets.push(clean)
  }
  return presets
}

export function capturePreset(data: SavedData, name: string, includePay: boolean, existing?: CustomPreset): CustomPreset {
  const { workMode, rate, salary, state, frequency } = data.settings
  const preset: CustomPreset = {
    id: existing?.id ?? crypto.getRandomValues(new Uint32Array(4)).join('-'),
    name: name.trim().slice(0, 40),
    workMode, mode: data.mode, entries: data.entries.map(day => ({ ...day })),
  }
  if (workMode === 'bi-weekly') preset.entries2 = data.entries2.map(day => ({ ...day }))
  if (includePay) preset.pay = { rate, salary, state, frequency }
  if (existing?.slot) preset.slot = existing.slot
  return preset
}

export function loadPreset(data: SavedData, preset: CustomPreset): Partial<SavedData> {
  const settings = { ...data.settings, ...preset.pay, workMode: preset.workMode, manual: false }
  return {
    settings, mode: preset.mode, entries: preset.entries.map(day => ({ ...day })),
    ...(preset.entries2 && { entries2: preset.entries2.map(day => ({ ...day })) }),
    options: { ...data.options, period: workPeriod(settings), periodPreview: false },
  }
}

export function upsertPreset(presets: CustomPreset[], preset: CustomPreset) {
  return presets.some(item => item.id === preset.id)
    ? presets.map(item => item.id === preset.id ? preset : item)
    : [...presets, preset]
}

export function renamePreset(presets: CustomPreset[], id: string, name: string) {
  const clean = name.trim().slice(0, 40)
  return clean ? presets.map(item => item.id === id ? { ...item, name: clean } : item) : presets
}

export function deletePreset(presets: CustomPreset[], id: string) {
  return presets.filter(item => item.id !== id)
}

export function pinPreset(presets: CustomPreset[], id: string, slot?: number) {
  return presets.map(item => {
    if (item.id !== id && (slot === undefined || item.slot !== slot)) return item
    const updated = { ...item }
    delete updated.slot
    if (item.id === id && slot !== undefined) updated.slot = slot
    return updated
  })
}
