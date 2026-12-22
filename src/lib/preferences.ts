import { FILING_STATUSES, PERIODS } from './taxEngine'
import type { Period } from './taxEngine'
import { STATES } from './stateTaxes'
import { makePreset } from './timesheet'
import type { DayEntry, EntryMode } from './timesheet'
import { frames } from './hgssFrames'
import type { Settings } from '../components/PaySettings'
import { isWeek, readPresets } from './presets'
import type { CustomPreset } from './presets'
import { readPartner } from './partners'
import type { Partner } from './partners'
import { salaryFrequencies, workModes, workPeriod } from './workModes'

export const skins = ['HGSS Classic', 'Classic Blue', 'Berry Pink', 'Team Rocket', 'Ecruteak Wood', 'Ho-Oh Crimson', 'Silph Co.']
export const periodLabels = { weekly: 'WK', biweekly: '2WK', semimonthly: '24/YR', monthly: 'MO', annual: 'YR' }
export const periods = (Object.keys(PERIODS) as Period[]).filter(period => period !== 'semimonthly')
export const salaryViews = Object.keys(PERIODS) as Period[]
export const storageKey = 'weekly-paycheck-2026-v1'
export type Options = {
  skin: number
  dark: boolean
  layout: 'wide' | 'stacked'
  sound: boolean
  frame: number
  period: Period
  periodPreview: boolean
  overtime: boolean
}
export type SavedData = {
  settings: Settings
  entries: DayEntry[]
  entries2: DayEntry[]
  presets: CustomPreset[]
  partner: Partner
  mode: EntryMode
  name: string
  options: Options
}

const defaults: Settings = { rate: '25.00', manual: false, paid: '40', paid2: '0', overtime: true, threshold: '40',
  filing: 'single', state: 'NJ', local: '0', njAllowances: '0', workMode: 'set-shifts', salary: '', frequency: 'biweekly' }
const bool = (value: unknown, fallback = false) => typeof value === 'boolean' ? value : fallback

export function setPayPeriod(options: Options, settings: Settings, preview?: Period): Options {
  const cycle = workPeriod(settings)
  return { ...options, period: preview ?? cycle, periodPreview: preview !== undefined && preview !== cycle }
}

export function applyPaySettings(data: SavedData, patch: Partial<Settings>): SavedData {
  const settings = { ...data.settings, ...patch }
  const options = { ...data.options, overtime: settings.overtime }
  const cycleChanged = settings.workMode !== data.settings.workMode ||
    (settings.workMode === 'salary' && settings.frequency !== data.settings.frequency)
  return { ...data, settings, options: cycleChanged ? setPayPeriod(options, settings) : options }
}

export function applySavedChange(data: SavedData, change: Partial<SavedData>): SavedData {
  const editedSchedule = change.entries || change.entries2 || (change.mode && change.mode !== data.mode)
  const next = { ...data, ...change }
  if (editedSchedule && !change.options && next.settings.workMode === 'bi-weekly') {
    next.options = setPayPeriod(next.options, next.settings)
  }
  return next
}

export function payPeriodBadge(options: Options) {
  return periodLabels[options.period] + (options.periodPreview ? ' (EST)' : '')
}

export function loadData(storage?: Pick<Storage, 'getItem'>): SavedData {
  let saved
  let legacyDark = false
  try {
    const source = storage ?? window.localStorage
    legacyDark = source.getItem('weekly-paycheck-theme') === 'dark'
    saved = JSON.parse(source.getItem(storageKey) ?? 'null')
  } catch {
    saved = null
  }
  const raw = saved?.settings ?? {}
  const settings = { ...defaults }
  for (const field of ['rate', 'paid', 'paid2', 'threshold', 'local', 'salary'] as const) {
    if (typeof raw[field] === 'string' && Number.isFinite(Number(raw[field]))) settings[field] = raw[field]
  }
  settings.manual = bool(raw.manual)
  if (typeof raw.filing === 'string' && Object.hasOwn(FILING_STATUSES, raw.filing)) settings.filing = raw.filing
  if (STATES.some(({ code }) => code === raw.state)) settings.state = raw.state
  if (typeof raw.workMode === 'string' && Object.hasOwn(workModes, raw.workMode)) settings.workMode = raw.workMode
  if (salaryFrequencies.includes(raw.frequency)) settings.frequency = raw.frequency
  if (typeof raw.njAllowances === 'string' || typeof raw.njAllowances === 'number') {
    const allowances = Number(raw.njAllowances)
    if (Number.isSafeInteger(allowances) && allowances >= 0) settings.njAllowances = String(allowances)
  }

  const options = saved?.options ?? {}
  const dark = bool(options.dark, legacyDark)
  const views = settings.workMode === 'salary' ? salaryViews : periods
  const cycle = workPeriod(settings)
  const period = options.periodPreview === true && views.includes(options.period) ? options.period as Period : cycle
  settings.overtime = bool(options.overtime, bool(raw.overtime, true))
  return {
    settings,
    mode: saved?.mode === 'shift' ? 'shift' : 'quick',
    entries: isWeek(saved?.entries) ? saved.entries : makePreset('standard'),
    entries2: isWeek(saved?.entries2) ? saved.entries2 : makePreset('clear'),
    presets: readPresets(saved?.presets),
    partner: readPartner(saved?.partner),
    name: typeof saved?.name === 'string' && saved.name.trim() ? saved.name.slice(0, 20) : 'PAYDAY',
    options: {
      skin: Number.isInteger(options.skin) && skins[options.skin] ? options.skin : dark ? 3 : 0,
      frame: Number.isInteger(options.frame) && frames[options.frame - 1] ? options.frame : 1,
      sound: bool(options.sound), dark, layout: options.layout === 'stacked' ? 'stacked' : 'wide',
      period, periodPreview: period !== cycle, overtime: settings.overtime,
    },
  }
}

export function saveData(data: SavedData, storage?: Pick<Storage, 'setItem'>) {
  try {
    const target = storage ?? window.localStorage
    target.setItem(storageKey, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
