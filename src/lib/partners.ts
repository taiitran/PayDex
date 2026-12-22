import names from '../assets/partner-names.json'

// English National Pokédex names from PokéAPI's pokemon_species_names.csv.
export const roster = ['Payday', ...names].map((name, id) => ({ name, id }))
export const classics = [0, 158, 155, 152, 25, 133, 143, 52, 94, 197, 448, 99, 258, 282]
export const dexNumber = (id: number) => '#' + String(id).padStart(3, '0')
export type Partner = { id: number; shiny: boolean; remote?: boolean }
export type SpriteState = 'sleep' | 'active' | 'overtime'

export function readPartner(value: Partial<Partner> | undefined): Partner {
  return {
    id: typeof value?.id === 'number' && roster[value.id] ? value.id : 0,
    shiny: value?.shiny === true,
    ...(value?.remote === true && { remote: true }),
  }
}

const searchable = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}|[^\p{Letter}\p{Number}]/gu, '')

export function findPartners(query: string, favorites: boolean) {
  const term = searchable(query)
  const number = /^\d+$/.test(term) ? Number(term) : null
  const candidates = favorites ? classics.map(id => roster[id]) : roster
  return candidates.filter(({ id, name }) => number !== null ? id === number : searchable(name).includes(term))
}

const sprites = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
const hgss = `${sprites}/versions/generation-iv/heartgold-soulsilver`
const animated = `${sprites}/versions/generation-v/black-white/animated`

export function spriteSources({ id, shiny }: Partner, state: SpriteState): string[] {
  if (!id || !roster[id]) return []
  const sources: string[] = []
  for (const variant of shiny ? ['/shiny', ''] : ['']) {
    if (state !== 'sleep' && id <= 649) sources.push(`${animated}${variant}/${id}.gif`)
    if (id <= 493) sources.push(`${hgss}${variant}/${id}.png`)
    sources.push(`${sprites}${variant}/${id}.png`)
    // The Home collection covers species missing from the default pixel set.
    if (id > 649) sources.push(`${sprites}/other/home${variant}/${id}.png`)
  }
  return sources
}
