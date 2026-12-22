import { useEffect, useState } from 'react'
import { Check, Settings2 } from 'lucide-react'
import { estimatePaycheck } from './lib/taxEngine'
import { makeStub } from './lib/paycheckExports'
import { applyPaySettings, applySavedChange, loadData, saveData, periods, salaryViews, setPayPeriod } from './lib/preferences'
import type { Options, SavedData } from './lib/preferences'
import { calculateWork, workDisclaimer } from './lib/workModes'
import { loadPreset } from './lib/presets'
import type { CustomPreset } from './lib/presets'
import type { SpriteState } from './lib/partners'
import { blip } from './lib/sound'
import { CoinIcon } from './components/PixelArt'
import SkillsScreen from './components/SkillsScreen'
import TouchScreen from './components/TouchScreen'
import SettingsStudio from './components/SettingsStudio'
import PartnerBox from './components/PartnerBox'
import PresetManager from './components/PresetManager'
import type { StudioTab } from './components/SettingsStudio'
import type { Settings } from './components/PaySettings'

export default function App() {
  const [data, setData] = useState(() => loadData())
  const [saved, setSaved] = useState(true)
  const [selection, setSelection] = useState('Take-home')
  const [studio, setStudio] = useState<{ tab: StudioTab; draft: Options } | null>(null)
  const [box, setBox] = useState<'partner' | 'presets' | 'save' | null>(null)
  const [scheduleVersion, setScheduleVersion] = useState(0)
  const [loaded, setLoaded] = useState('')
  const options = studio?.draft ?? data.options
  const settings = { ...data.settings, overtime: options.overtime }
  const work = calculateWork(data.entries, data.entries2, data.mode, settings)
  const inputs = { weeklyGross: work.weekly.grossPay, annualGross: work.annualGross, filing: settings.filing,
    state: settings.state, localRate: Number(settings.local), period: options.period, njAllowances: Number(settings.njAllowances) }
  const stub = makeStub(estimatePaycheck(inputs), inputs, work.weekly)
  const spriteState: SpriteState = work.worked === 0 ? 'sleep' : work.overtimeHours > 0 ? 'overtime' : 'active'
  const disclaimer = workDisclaimer(settings.workMode)
  const viewPeriods = settings.workMode === 'salary' ? salaryViews : periods

  useEffect(() => { setSaved(saveData(data)) }, [data])
  useEffect(() => {
    if (!loaded) return
    const timer = setTimeout(() => setLoaded(''), 2500)
    return () => clearTimeout(timer)
  }, [loaded, scheduleVersion])

  function update(change: Partial<SavedData>) {
    setData(current => applySavedChange(current, change))
  }

  function changeOptions(next: Options) {
    update({ options: next, settings: { ...data.settings, overtime: next.overtime } })
  }

  function changeSettings(patch: Partial<Settings>) {
    setData(current => applyPaySettings(current, patch))
  }

  function cyclePeriod() {
    const next = viewPeriods[(viewPeriods.indexOf(options.period) + 1) % viewPeriods.length]
    changeOptions(setPayPeriod(options, settings, next))
  }

  function openStudio(tab: StudioTab) {
    setStudio({ tab, draft: data.options })
  }

  function openPartner() {
    setSelection('Partner')
    setBox('partner')
  }

  function usePreset(preset: CustomPreset) {
    update(loadPreset(data, preset))
    setScheduleVersion(version => version + 1)
    setLoaded(`Loaded ${preset.name}.`)
    setBox(null)
    blip(options.sound, 'confirm')
  }

  return (
    <div className="app" data-skin={options.skin} data-dark={options.dark} data-layout={options.layout}
      onClickCapture={event => {
        const button = (event.target as Element).closest('button')
        if (button && !studio) blip(options.sound, button.hasAttribute('aria-selected') ? 'switch' : 'press')
      }}>
      <a className="skip" href="#entry">Skip to time entry</a>
      <header className="mast">
        <div className="brand"><CoinIcon/><h1>PAYDEX</h1><span>Paycheck Calculator</span></div>
        <div className="mast-actions">
          <span className="year">2026</span>
          <button className="hardware" aria-label="Open options" onClick={() => openStudio('options')}><Settings2 size={19}/>Options</button>
        </div>
      </header>
      <main>
        <SkillsScreen {...{ settings, options, stub, selection, cyclePeriod, openPartner, spriteState }} worked={work.worked}
          partner={data.partner}
          name={data.name} onName={name => update({ name })} select={setSelection} change={changeSettings} />
        <TouchScreen key={scheduleVersion} {...{ data, stub, inputs, selection, update, cyclePeriod, openStudio, disclaimer, usePreset }}
          weeks={work.weeks} openPresets={create => setBox(create ? 'save' : 'presets')}
          change={changeSettings} select={setSelection} />
      </main>
      <footer className="foot">
        <span>{disclaimer} Actual withholding may vary.</span>
        <span role="status">{saved && <Check size={16}/>} {loaded || (saved ? 'Saved on this device' : 'Storage unavailable')}</span>
      </footer>
      {studio && <SettingsStudio tab={studio.tab} options={studio.draft}
        {...{ viewPeriods, openPartner }} settings={settings}
        onPreview={(tab, draft) => setStudio({ tab, draft })}
        close={confirm => {
          if (confirm) changeOptions(studio.draft)
          blip(options.sound, confirm ? 'confirm' : 'cancel')
          setStudio(null)
        }} />}
      {box === 'partner' && <PartnerBox partner={data.partner} state={spriteState} close={() => setBox(null)} select={partner => {
        update({ partner })
        setSelection('Partner')
        setBox(null)
        blip(options.sound, 'confirm')
      }}/>}
      {(box === 'save' || box === 'presets') && <PresetManager data={data} create={box === 'save'}
        update={presets => update({ presets })} load={usePreset} close={() => setBox(null)}/>}
    </div>
  )
}
