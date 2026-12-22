import type { CSSProperties } from 'react'

// Original 16 × 6 edge motifs. The border repeats them between the four fixed corners.
const motifs = {
  rail: 'M0 3h16v1H0z',
  bolts: 'M2 2h3v3H2zM10 2h3v3h-3z',
  steps: 'M0 3h4v2H0zm4-1h4v2H4zm4 1h4v2H8zm4-1h4v2h-4z',
  dash: 'M1 3h5v2H1zm8 0h5v2H9z',
  leaf: 'M1 2h4v1h2v2H3V4H1zm8 3h4V4h2V2h-4v1H9z',
  stars: 'M3 1h2v2h2v1H5v2H3V4H1V3h2zm9 1h2v3h-2z',
  gems: 'M3 1h2v2h2v2H5v1H3V5H1V3h2zm8 0h2v2h2v2h-2v1h-2V5H9V3h2z',
  wave: 'M0 2h4v2h4V2h4v2h4v2h-5V4H9v2H3V4H0z',
  scallop: 'M1 2h5v1h2v2H0V3h1zm8 0h5v1h2v2H8V3h1z',
  checks: 'M0 2h4v2H0zm4 2h4v2H4zm4-2h4v2H8zm4 2h4v2h-4z',
  bricks: 'M1 1h6v2H1zm8 0h6v2H9zM0 4h3v2H0zm5 0h6v2H5zm8 0h3v2h-3z',
  points: 'M2 3h2v2H2zm5-2h2v2H7zm5 2h2v2h-2z',
}

function frame(name: string, ink: string, base: string, light: string, motif: keyof typeof motifs) {
  const edge = `<path d="${motifs[motif]}" fill="${light}"/>`
  const edges = [0, 90, 180, 270].map(turn =>
    `<g transform="rotate(${turn} 16 16) translate(8 0)">${edge}</g>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" shape-rendering="crispEdges">
    <path fill="${ink}" d="M2 0h28v2h2v28h-2v2H2v-2H0V2h2z"/>
    <path fill="${base}" d="M3 1h26v2h2v26h-2v2H3v-2H1V3h2z"/>
    <path fill="${ink}" d="M6 6h20v20H6z"/>
    <path fill="${light}" d="M3 3h4v1H4v3H3zm22 0h4v4h-1V4h-3zM3 25h1v3h3v1H3zm25 0h1v4h-4v-1h3z"/>
    ${edges}
  </svg>`
  const style: CSSProperties = { borderImageSource: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` }
  return { name, style }
}

export const frames = [
  frame('Classic Charcoal-Gold', '#252434', '#535261', '#eec878', 'rail'),
  frame('Silver Slate', '#273246', '#6e8196', '#e2eff2', 'bolts'),
  frame('Ruby Red', '#651e30', '#ca3855', '#ffa7b7', 'steps'),
  frame('Cerulean Blue', '#113d68', '#1989c8', '#b0f0ff', 'dash'),
  frame('Leaf Green', '#26492b', '#5a9b3d', '#dbff97', 'leaf'),
  frame('Sunset Orange', '#64290c', '#d26d28', '#ffe09d', 'steps'),
  frame('Amethyst Purple', '#392052', '#8b5db2', '#ede0ff', 'gems'),
  frame('Starry Gold', '#705106', '#cb941e', '#fff6b6', 'stars'),
  frame('Frost Diamond', '#355165', '#85b6c4', '#eaffff', 'gems'),
  frame('Midnight Ember', '#211c2c', '#454054', '#fa9259', 'points'),
  frame('Ocean Teal', '#103d51', '#248395', '#a8f3e8', 'wave'),
  frame('Rose Quartz', '#65384c', '#b65879', '#ffd2df', 'gems'),
  frame('Scalloped Sea', '#244b55', '#398d89', '#b1edcb', 'scallop'),
  frame('Mossy Wood', '#503d29', '#868251', '#d9e197', 'leaf'),
  frame('Cloud Puff', '#567381', '#9fc5d2', '#f4fcff', 'scallop'),
  frame('Golden Crest', '#633a19', '#be8130', '#ffeb91', 'checks'),
  frame('Pink Lace', '#85456b', '#c783aa', '#fff0f7', 'checks'),
  frame('Sky Blossom', '#345b87', '#659bc5', '#ffdaef', 'points'),
  frame('Brick Wall', '#55291e', '#a85c3d', '#e7af84', 'bricks'),
  frame('Starry Navy', '#20264e', '#384a87', '#cad8ff', 'stars'),
]
