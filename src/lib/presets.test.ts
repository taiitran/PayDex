import { expect, it } from 'vitest'
import { capturePreset, deletePreset, loadPreset, pinPreset, renamePreset, upsertPreset } from './presets'
import { loadData, saveData, setPayPeriod } from './preferences'
import { makePreset } from './timesheet'

it('creates, loads, overwrites, renames, pins, and deletes presets across storage reloads', () => {
  let value: string | null = null
  const storage = { getItem: () => value, setItem: (_key: string, next: string) => { value = next } }
  const data = loadData(storage)
  data.settings = { ...data.settings, workMode: 'bi-weekly', rate: '27', state: 'PA' }
  data.entries2 = makePreset('partTime')
  data.mode = 'shift'
  const preset = capturePreset(data, ' Opening Shift ', true)
  data.presets = upsertPreset(data.presets, preset)
  data.presets = pinPreset(data.presets, preset.id, 2)
  expect(saveData(data, storage)).toBe(true)
  const reloaded = loadData(storage)
  expect(reloaded.presets[0]).toMatchObject({ name: 'Opening Shift', slot: 2, entries2: data.entries2, pay: { rate: '27', state: 'PA' } })
  const target = loadData({ getItem: () => null })
  target.options = setPayPeriod(target.options, target.settings, 'monthly')
  expect(loadPreset(target, reloaded.presets[0])).toMatchObject({
    entries2: data.entries2, mode: 'shift', settings: { workMode: 'bi-weekly', rate: '27', state: 'PA' },
    options: { period: 'biweekly', periodPreview: false },
  })
  reloaded.entries2 = makePreset('clear')
  reloaded.presets = upsertPreset(reloaded.presets, capturePreset(reloaded, preset.name, false, reloaded.presets[0]))
  reloaded.presets = renamePreset(reloaded.presets, preset.id, 'Summer Schedule')
  saveData(reloaded, storage)
  const overwritten = loadData(storage)
  expect(overwritten.presets).toHaveLength(1)
  expect(overwritten.presets[0]).toMatchObject({ entries2: makePreset('clear'), slot: 2, name: 'Summer Schedule' })
  expect(overwritten.presets[0].pay).toBeUndefined()
  const replacement = capturePreset(data, 'Second schedule', false)
  overwritten.presets = pinPreset(upsertPreset(overwritten.presets, replacement), replacement.id, 2)
  expect(overwritten.presets.map(item => item.slot)).toEqual([undefined, 2])
  overwritten.presets = deletePreset(overwritten.presets, replacement.id)
  saveData(overwritten, storage)
  expect(loadData(storage).presets.map(item => item.name)).toEqual(['Summer Schedule'])
})
