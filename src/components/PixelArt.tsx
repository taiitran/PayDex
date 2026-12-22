import { useEffect, useId, useState } from 'react'

const icons = {
  calendar: <>
    <path d="M1 2h3V1h2v1h4V1h2v1h3v13H1z"/>
    <path fill="#fff9e3" d="M2 6h12v7H2z"/>
    <path fill="#f27651" d="M2 3h12v2H2z"/>
    <path fill="#638abf" d="M3 7h2v2H3zm4 0h2v2H7zm4 0h2v2h-2zm-8 3h2v2H3zm4 0h2v2H7z"/>
    <path fill="#ffc84c" d="M10 10h3v2h-3z"/>
  </>,
  sand: <>
    <path d="M2 1h12v3h-1v2h-2v1h-1v2h1v1h2v2h1v3H2v-3h1v-2h2V9h1V7H5V6H3V4H2z"/>
    <path fill="#d6f7fc" d="M4 4h8v1h-2v1H9v4h2v1h1v1H4v-1h1v-1h2V6H6V5H4z"/>
    <path fill="#ed9e34" d="M3 2h10v1H3zm0 11h10v1H3zM6 5h4v1H6zm1 1h2v2H7zm0 4h2v1h2v1H5v-1h2z"/>
  </>,
  bolt: <>
    <path d="M9 0h4v3h-1v2h-1v1h4v2h-2v2h-2v2H9v2H7v2H4v-3h1v-3H1V8h2V6h2V4h2V2h2z"/>
    <path fill="#ff9326" d="M10 1h2v1h-1v3h-1v2h3v1h-1v1h-2v2H8v2H6v-2h1V9H3V8h1V7h2V5h2V3h2z"/>
    <path fill="#fff469" d="M10 2h1v1h-1v2H9v2H8v1h3v1H8v2H7V8H5V7h2V5h1V4h2z"/>
  </>,
  clock: <>
    <path d="M6 0h4v2h2v1h2v2h1v7h-2v2h-2v1H5v-1H3v-2H1V5h1V3h2V2h2z"/>
    <path fill="#9377d7" d="M5 3h6v1h2v2h1v5h-2v2H4v-2H2V6h1V4h2z"/>
    <path fill="#f9f6ff" d="M5 4h6v2h1v5h-2v1H6v-1H4V6h1z"/>
    <path d="M7 5h2v3h2v1H7z"/>
  </>,
  copy: <>
    <path d="M1 0h11v3h3v13H4v-3H1z"/>
    <path fill="#71b5ef" d="M2 1h9v2H4v9H2z"/>
    <path fill="#e8f8fc" d="M5 4h9v11H5z"/>
    <path fill="#4083ab" d="M6 6h7v2H6zm0 3h6v1H6zm0 2h7v1H6zm0 2h4v1H6z"/>
  </>,
  save: <>
    <path d="M1 1h12v2h2v12H1z"/>
    <path fill="#4ac49e" d="M2 2h10v2h2v10H2z"/>
    <path d="M4 2h8v5H4zm0 7h8v5H4z"/>
    <path fill="#faffdf" d="M5 10h6v4H5zM5 2h6v4H5z"/>
    <path fill="#558080" d="M9 2h1v3H9zm-3 9h4v1H6z"/>
  </>,
}

export function ActionIcon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" fill="#273349">{icons[name]}</svg>
}

export function CoinIcon() {
  return <svg className="coin-icon" viewBox="0 0 20 20" fill="#25293b" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M6 0h8v1h2v2h2v2h1v2h1v6h-1v2h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1v-2H0V7h1V5h1V3h2V1h2z"/>
    <path fill="#ed8b21" d="M6 2h8v1h2v2h1v2h1v6h-1v2h-2v2h-2v1H6v-1H4v-2H3v-2H2V7h1V5h1V3h2z"/>
    <path fill="#ffdc4e" d="M6 2h7v1h2v2h1v2h1v5h-1v2h-2v2H6v-1H4v-2H3V7h1V5h2z"/>
    <path fill="#fff8be" d="M6 3h6v1H6zM4 5h2v3H4z"/>
    <path d="M7 5h6v1h1v4h-1v1H9v1h3v1H9v2H7v-2H6v-1h1v-1H6V9h1zM9 7v2h3V7z" fillRule="evenodd"/>
  </svg>
}

export function PaySprite({ hours, hasOvertime }: { hours: number; hasOvertime: boolean }) {
  const id = useId()
  const sleeping = hours === 0
  const overtime = hasOvertime
  return (
    <svg viewBox="0 0 64 48" className={`sprite ${sleeping ? 'sleep' : overtime ? 'overtime' : 'active'}`}
      role="img" aria-label={`${sleeping ? 'Sleeping' : overtime ? 'Sparkling' : 'Active'} winged payday coin`} shapeRendering="crispEdges">
      <defs>
        <g id={`wing-${id}`} fill="#263346">
          <path d="M0 0h4v2h4v2h4v2h5v2h4v12h-9v-2H8v-2H5v-2H3v-4H1V7H0z"/>
          <path fill="#a1cbe5" d="M2 3h2v1h4v2h4v2h5v2h2v8h-7v-2H8v-2H5v-3h3v-1H5V8H3V6H2z"/>
          <path fill="#fffef6" d="M2 3h2v1h4v2h4v2h4v2h2v4h-4v-2h-4v-2H7V8H4V6H2zm4 9h4v2h3v1H9v-1H6z"/>
        </g>
        <path id={`spark-${id}`} fill="#ffcf32" d="M3 0h2v3h3v2H5v3H3V5H0V3h3z"/>
      </defs>
      <path fill="#233752" opacity=".2" d="M21 42h22v1h4v2h-4v1H21v-1h-4v-2h4z"/>
      {overtime && <g className="aura"><use href={`#spark-${id}`} x="6" y="5"/><use href={`#spark-${id}`} x="48" y="2"/><use href={`#spark-${id}`} x="51" y="32"/><use href={`#spark-${id}`} x="10" y="34"/></g>}
      <g className="coin-body">
        <use href={`#wing-${id}`} x="1" y="12"/><use href={`#wing-${id}`} x="1" y="12" transform="translate(64) scale(-1 1)"/>
        <path fill="#3b2831" d="M22 32h8v7h-3v2H17v-5h2v-2h3zm12 0h8v2h3v2h2v5H37v-2h-3z"/>
        <path fill="#cc532c" d="M22 35h6v3h-3v1h-6v-2h3zm14 0h6v2h3v2h-6v-1h-3z"/>
        <path fill="#382736" d="M26 6h12v2h4v2h2v3h2v3h2v12h-2v3h-2v3h-3v2h-4v2H26v-2h-4v-2h-3v-3h-2v-3h-1V16h2v-3h2v-3h2V8h4z"/>
        <path fill="#db7424" d="M26 8h12v2h4v3h2v4h2v10h-2v4h-3v2h-4v3H26v-2h-4v-3h-3v-4h-1V17h2v-4h2v-3h4z"/>
        <path fill="#ffcf35" d="M26 8h10v2h4v2h2v3h2v12h-2v3h-3v2h-4v2h-9v-2h-4v-3h-2v-3h-2v-9h2v-4h2v-3h4z"/>
        <path fill="#fff5a9" d="M26 9h10v2H26zm-4 3h4v2h-2v2h-2zm-2 5h2v6h-2zm18 12h3v2h-3z"/>
        <path fill="#f4a629" d="M28 12h8v2h3v2h2v9h-2v3h-3v2h-9v-2h-3v-3h-1v-8h2v-3h3z"/>
        <path fill="#ffe36b" d="M28 14h8v2h3v2h1v7h-2v3h-3v2h-7v-2h-3v-3h-1v-6h2v-3h2z"/>
        <path fill="#372634" d={sleeping ? 'M25 23h5v1h-5zm9 0h5v1h-5z' : 'M26 19h3v6h-3zm9 0h3v6h-3z'}/>
        {!sleeping && <path fill="white" d="M26 19h2v2h-2zm9 0h2v2h-2z"/>}
        <path fill="#422938" d="M30 25h1v1h2v-1h1v2h-4z"/>
        <path fill="#ed8353" d="M24 25h4v2h-4zm12 0h4v2h-4z"/>
      </g>
      {sleeping && <path fill="#536b8b" d="M42 5h6v2h-2v2h-2v1h4v2h-6V9h2V7h-2zm9-4h7v2h-2v2h-2v1h4v2h-7V6h1V4h2V3h-3z"/>}
    </svg>
  )
}

export function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <time className="gear-clock">
    {now.toTimeString().slice(0, 5)} {now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
    <span className="signal" aria-hidden="true"><i/><i/><i/><i/></span>
  </time>
}
