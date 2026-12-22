import { expect, it } from 'vitest'
import { findPartners, readPartner, roster, spriteSources } from './partners'

it('bundles the full National Pokédex and searches names, numbers, and classics', () => {
  expect(roster).toHaveLength(1026)
  expect(findPartners('#000', false)).toEqual([{ id: 0, name: 'Payday' }])
  expect(findPartners('1025', false)).toEqual([{ id: 1025, name: 'Pecharunt' }])
  expect(findPartners('flabebe', false)[0].id).toBe(669)
  expect(findPartners('totodile', true)[0].id).toBe(158)
  expect(readPartner({ id: 1026, shiny: true })).toEqual({ id: 0, shiny: true })
})

it('resolves Payday, Gen IV static sleep, and Gen V animated idle and overtime', () => {
  expect(spriteSources({ id: 0, shiny: true }, 'active')).toEqual([])
  const partner = { id: 493, shiny: false }
  expect(spriteSources(partner, 'sleep')).toEqual([
    expect.stringMatching(/heartgold-soulsilver\/493\.png$/), expect.stringMatching(/pokemon\/493\.png$/),
  ])
  expect(spriteSources(partner, 'active')[0]).toMatch(/black-white\/animated\/493\.gif$/)
  expect(spriteSources(partner, 'overtime')).toEqual(spriteSources(partner, 'active'))
})

it('tries shiny variants first and skips unsupported game generations', () => {
  expect(spriteSources({ id: 158, shiny: true }, 'active').map(url => url.split('/').slice(-3).join('/'))).toEqual([
    'animated/shiny/158.gif', 'heartgold-soulsilver/shiny/158.png', 'pokemon/shiny/158.png',
    'black-white/animated/158.gif', 'generation-iv/heartgold-soulsilver/158.png', 'sprites/pokemon/158.png',
  ])
  expect(spriteSources({ id: 649, shiny: false }, 'active')).toHaveLength(2)
  const newest = spriteSources({ id: 1025, shiny: true }, 'overtime')
  expect(newest[0]).toMatch(/pokemon\/shiny\/1025\.png$/)
  expect(newest[1]).toMatch(/other\/home\/shiny\/1025\.png$/)
  expect(newest.at(-1)).toMatch(/other\/home\/1025\.png$/)
})
