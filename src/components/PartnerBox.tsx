import { useState } from 'react'
import { dexNumber, findPartners, roster } from '../lib/partners'
import type { Partner, SpriteState } from '../lib/partners'
import PartnerSprite from './PartnerSprite'
import ScreenDialog from './ScreenDialog'

const pageSize = 24
export default function PartnerBox({ partner, state, select, close }: {
  partner: Partner; state: SpriteState; select: (value: Partner) => void; close: () => void
}) {
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState(false)
  const [preview, setPreview] = useState(partner)
  const [sleep, setSleep] = useState(false)
  const [page, setPage] = useState(0)
  const results = findPartners(query, favorites)
  const pages = Math.max(1, Math.ceil(results.length / pageSize))

  return <ScreenDialog title="Partner Box" close={close}>
    <div className="bag-tools">
      <input autoFocus type="search" aria-label="Search partners" placeholder="Name or Pokédex number"
        value={query} onChange={event => { setQuery(event.target.value); setPage(0) }}/>
      <button className="bag-pill" aria-pressed={favorites} onClick={() => { setFavorites(current => !current); setPage(0) }}>Johto &amp; Classics</button>
    </div>
    <div className="partner-layout">
      <div className="partner-preview inset">
        <PartnerSprite partner={preview} state={sleep ? 'sleep' : state}/>
        <strong>{dexNumber(preview.id)} {roster[preview.id].name}</strong>
        <button className="bag-pill" aria-pressed={preview.shiny} onClick={() => setPreview(current => ({ ...current, shiny: !current.shiny }))}>★ Shiny</button>
        <button className="bag-pill" aria-pressed={sleep} onClick={() => setSleep(current => !current)}>Sleep preview</button>
      </div>
      <div className="partner-roster">
        <div className="partner-results" role="group" aria-label="Matching partners">
          {results.slice(page * pageSize, (page + 1) * pageSize).map(({ id, name }) =>
            <button className="bag-pill" key={id} aria-pressed={preview.id === id}
              onClick={() => setPreview({ ...preview, id })}><small>{dexNumber(id)}</small> {name}</button>)}
          {!results.length && <p>No matching partners.</p>}
        </div>
        <div className="bag-page">
          <button className="bag-pill" aria-label="Previous partner page" disabled={!page} onClick={() => setPage(page - 1)}>◀</button>
          <span role="status">{page + 1} / {pages} · {results.length} partners</span>
          <button className="bag-pill" aria-label="Next partner page" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>▶</button>
        </div>
      </div>
    </div>
    <p className="rule-hint">
      <label><input type="checkbox" checked={preview.remote === true}
        onChange={event => setPreview({ ...preview, remote: event.target.checked })}/> Load online partner art</label>
      {' '}GitHub receives your IP address and requested sprite (Pokémon and Shiny choice).
    </p>
    <footer><button className="blue" onClick={() => select(preview)}>Choose Partner</button></footer>
  </ScreenDialog>
}
