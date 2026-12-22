import { useEffect, useRef } from 'react'
import { frames } from '../lib/hgssFrames'
import { periodLabels, setPayPeriod, skins } from '../lib/preferences'
import type { Options } from '../lib/preferences'
import { blip } from '../lib/sound'
import { Clock } from './PixelArt'
import type { Period } from '../lib/taxEngine'
import type { Settings } from './PaySettings'

const pages = { options: 'Options', frames: 'Window Frames', skins: 'PokéGear' }
export type StudioTab = keyof typeof pages
type Props = {
  tab: StudioTab
  options: Options
  onPreview: (tab: StudioTab, next: Options) => void
  close: (confirm: boolean) => void
  viewPeriods: Period[]
  openPartner: () => void
  settings: Settings
}

export default function SettingsStudio({ tab, options, onPreview, close, viewPeriods, openPartner, settings }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { frame, skin, sound, dark, layout, period, overtime } = options

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  function preview(patch: Partial<Options>) {
    blip(patch.sound ?? sound, 'toggle')
    onPreview(tab, { ...options, ...patch })
  }

  function cycle(step: number) {
    preview({ frame: (frame - 1 + step + frames.length) % frames.length + 1 })
  }

  function choices<T extends string | boolean>(label: string, values: readonly T[], value: T, names: string[], change: (next: T) => void) {
    return <fieldset className="option">
      <legend className="sr-only">{label}</legend>
      <strong aria-hidden="true">{label}</strong>
      <div>{values.map((choice, i) =>
        <label className="choice" key={names[i]}>
          <input type="radio" name={label} checked={choice === value} onChange={() => change(choice)}/>
          <span>{names[i]}</span>
        </label>)}</div>
    </fieldset>
  }

  return (
    <dialog className="studio" ref={dialog} aria-label="PAYDEX preferences" onCancel={event => { event.preventDefault(); close(false) }}>
      <nav aria-label="Settings views">
        {(Object.keys(pages) as StudioTab[]).map(key =>
          <button key={key} aria-pressed={key === tab} onClick={() => {
            blip(sound, 'switch')
            onPreview(key, options)
          }}>{pages[key]}</button>)}
      </nav>
      {tab === 'options' && <div className="option-menu">
        {choices('Color mode', [false, true], dark, ['Light', 'Dark'], value =>
          preview({ dark: value, skin: skin === 0 || skin === 3 ? value ? 3 : 0 : skin }))}
        {choices('DS layout', ['stacked', 'wide'], layout, ['Stacked', 'Wide'], value => preview({ layout: value }))}
        {choices('Sound SFX', [true, false], sound, ['On', 'Off'], value => preview({ sound: value }))}
        {choices('Pay period', viewPeriods, period, viewPeriods.map(p => periodLabels[p]), value => preview(setPayPeriod(options, settings, value)))}
        {choices('Overtime', [true, false], overtime, ['1.5x', 'Off'], value => preview({ overtime: value }))}
        <div className="option" onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
          event.preventDefault()
          cycle(event.key === 'ArrowRight' ? 1 : -1)
        }}>
          <strong>Frame</strong>
          <div className="stepper">
            <button aria-label="Previous frame" onClick={() => cycle(-1)}>◄</button>
            <output>Type {frame}</output>
            <button aria-label="Next frame" onClick={() => cycle(1)}>►</button>
          </div>
        </div>
      </div>}
      {tab === 'frames' && <div className="frame-grid">
        {frames.map(({ name, style }, i) =>
          <button key={name} aria-pressed={i + 1 === frame} onClick={() => preview({ frame: i + 1 })}>
            <span className="dialogue" style={style}>Type {i + 1}</span>{name}
          </button>)}
      </div>}
      {tab === 'skins' && <div className="skin-studio">
        <div className="clock-panel"><Clock/></div>
        <div className="skin-grid">
          {skins.map((name, i) => <button key={name} aria-pressed={i === skin} onClick={() => preview({ skin: i, dark: i === 3 })}>
            <span data-skin={i} className="skin-thumb"><b>{i}</b></span>{name}
          </button>)}
        </div>
      </div>}
      <div className="dialogue sample" style={frames[frame - 1].style}>
        <strong>Window Type {frame}</strong> — Sample Paycheck Memo
      </div>
      <footer>
        {tab === 'options' && <button className="blue" onClick={openPartner}>Partner Box</button>}
        <button className="blue" onClick={() => close(true)}>Confirm</button>
        <button className="blue" onClick={() => close(false)}>Quit</button>
      </footer>
    </dialog>
  )
}
