import { useState } from 'react'
import { PaySprite } from './PixelArt'
import { roster, spriteSources } from '../lib/partners'
import type { Partner, SpriteState } from '../lib/partners'

export default function PartnerSprite({ partner, state }: { partner: Partner; state: SpriteState }) {
  if (!partner.id || !partner.remote) return <PaySprite hours={state === 'sleep' ? 0 : 1} hasOvertime={state === 'overtime'}/>

  // Both variants load on partner selection regardless of hours. Payroll state only controls visibility.
  return <span className="partner-art" key={`${partner.id}/${partner.shiny}`}>
    <span hidden={state !== 'sleep'}><SpriteImage {...{ partner, state }} variant="sleep"/></span>
    <span hidden={state === 'sleep'}><SpriteImage {...{ partner, state }} variant="active"/></span>
  </span>
}

function SpriteImage({ partner, state, variant }: { partner: Partner; state: SpriteState; variant: 'sleep' | 'active' }) {
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)
  const url = spriteSources(partner, variant)[attempt]
  const visualState = variant === 'sleep' ? 'sleep' : state === 'overtime' ? 'overtime' : 'active'
  if (!url) return <PaySprite hours={visualState === 'sleep' ? 0 : 1} hasOvertime={visualState === 'overtime'}/>

  return <span className={`partner-sprite ${visualState}`}>
    {!ready && <PaySprite hours={visualState === 'sleep' ? 0 : 1} hasOvertime={visualState === 'overtime'}/>}
    <img key={url} src={url} alt={roster[partner.id].name} className={ready ? 'ready' : ''}
      crossOrigin="anonymous" referrerPolicy="no-referrer"
      onLoad={() => setReady(true)} onError={() => { setReady(false); setAttempt(value => value + 1) }}/>
    {ready && visualState === 'sleep' && <b className="sleep-text" aria-hidden="true">Zzz</b>}
    {ready && visualState === 'overtime' && <span className="sparkles aura" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span>}
  </span>
}
