import { describe, expect, it } from 'vitest'
import { frames } from './hgssFrames'
import { applyPaySettings, applySavedChange, loadData, payPeriodBadge, saveData, setPayPeriod, skins, storageKey } from './preferences'

function memory() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  }
}

describe('saved preferences', () => {
  it('recovers from objects where primitive settings and preset modes are expected', () => {
    const storage = memory()
    const initial = loadData(storage)
    const invalid = { toString: null, valueOf: null }
    storage.setItem(storageKey, JSON.stringify({
      settings: { workMode: invalid, njAllowances: invalid },
      presets: [{ id: 'fixture', name: 'Synthetic', workMode: invalid }],
    }))
    expect(loadData(storage)).toEqual(initial)
  })

  it('restores explicit online artwork consent and keeps legacy partners offline', () => {
    const storage = memory()
    const data = loadData(storage)
    data.partner = { id: 25, shiny: false }
    saveData(data, storage)
    expect(loadData(storage).partner.remote).toBeUndefined()
    data.partner.remote = true
    saveData(data, storage)
    expect(loadData(storage).partner.remote).toBe(true)
  })

  it('persists salary frequency, both weeks, and the selected shiny partner', () => {
    const storage = memory()
    const data = loadData(storage)
    data.settings = { ...data.settings, workMode: 'salary', salary: '62400', frequency: 'semimonthly' }
    data.options.period = 'semimonthly'
    data.entries2[0].hours = '5.75'
    data.partner = { id: 1025, shiny: true }
    expect(saveData(data, storage)).toBe(true)
    expect(loadData(storage)).toEqual(data)
  })

  it('round-trips all skins, frames, and options', () => {
    const storage = memory()
    const data = loadData(storage)
    expect(data.options).toMatchObject({ skin: 0, frame: 1, sound: false, dark: false, layout: 'wide' })
    expect(new Set(frames.map(frame => frame.style.borderImageSource)).size).toBe(20)
    expect(skins).toHaveLength(7)
    data.name = 'Weekend'
    data.settings.overtime = false
    data.options = { ...setPayPeriod(data.options, data.settings, 'monthly'), layout: 'stacked', sound: true, dark: true, overtime: false }
    for (let i = 0; i < 20; i++) {
      data.options.frame = i + 1
      data.options.skin = i % 7
      expect(saveData(data, storage)).toBe(true)
      expect(loadData(storage)).toEqual(data)
    }
  })

  it.each([[-1, 0], [7, 21], [1.2, 2.5], ['2', '3']])('validates skin %s and frame %s', (skin, frame) => {
    const storage = memory()
    const defaults = loadData(storage)
    storage.setItem(storageKey, JSON.stringify({ options: { skin, frame, period: 'hourly', dark: 'yes', sound: 1, layout: 'tall', overtime: 0 } }))
    expect(loadData(storage)).toEqual(defaults)
  })

  it('migrates earlier preferences and defaults the display to the work cycle', () => {
    const storage = memory()
    storage.setItem('weekly-paycheck-theme', 'dark')
    storage.setItem(storageKey, JSON.stringify({ period: 'annual', settings: { rate: '35', overtime: false }, mode: 'shift' }))
    expect(loadData(storage)).toMatchObject({ options: { dark: true, skin: 3, period: 'weekly', overtime: false }, settings: { rate: '35' }, mode: 'shift' })
  })

  it('sets the display cycle on mode and salary frequency changes while preserving Week 2', () => {
    const data = loadData(memory())
    data.entries2[0].hours = '16.75'
    const biweekly = applyPaySettings(data, { workMode: 'bi-weekly' })
    expect(biweekly.options).toMatchObject({ period: 'biweekly', periodPreview: false })
    const repeating = applyPaySettings(biweekly, { workMode: 'set-shifts' })
    expect(repeating.options.period).toBe('weekly')
    expect(repeating.entries2[0].hours).toBe('16.75')
    const salary = applyPaySettings(repeating, { workMode: 'salary', frequency: 'semimonthly' })
    expect(salary.options.period).toBe('semimonthly')
    expect(applyPaySettings(salary, { frequency: 'monthly' }).options.period).toBe('monthly')
    expect(applyPaySettings(salary, { workMode: 'bi-weekly' }).entries2[0].hours).toBe('16.75')
  })

  it('migrates stale bi-weekly periods, preserves explicit previews, and returns to 2WK on a time edit', () => {
    const storage = memory()
    const data = applyPaySettings(loadData(storage), { workMode: 'bi-weekly', njAllowances: '2' })
    saveData({ ...data, options: { ...data.options, period: 'monthly' } }, storage)
    expect(loadData(storage).options.period).toBe('biweekly')
    saveData({ ...data, options: setPayPeriod(data.options, data.settings, 'monthly') }, storage)
    const preview = loadData(storage)
    expect(payPeriodBadge(preview.options)).toBe('MO (EST)')
    expect(preview.settings.njAllowances).toBe('2')
    const updated = applySavedChange(preview, { entries2: preview.entries2.map(day => ({ ...day, hours: '1' })) })
    expect(payPeriodBadge(updated.options)).toBe('2WK')
  })

  it('recovers from corrupt or inaccessible storage', () => {
    const storage = memory()
    const data = loadData(storage)
    storage.setItem(storageKey, '{')
    expect(loadData(storage)).toEqual(data)
    const fail = () => { throw new Error('Unavailable') }
    expect(loadData({ getItem: fail })).toEqual(data)
    expect(saveData(data, { setItem: fail })).toBe(false)
  })
})
