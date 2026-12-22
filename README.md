# PayDex

PayDex is a weekly and bi-weekly paycheck calculator styled after the Pokémon HeartGold & SoulSilver DS interface. Enter your hours, shift times, or salary to see your estimated 2026 take-home pay, itemized federal/FICA/state withholdings, and New Jersey payroll deductions in real time.

**Try it live:** [my-pay-dex.vercel.app](https://my-pay-dex.vercel.app)

<p align="center">
  <img src="docs/screenshots/overview.jpg" width="820" alt="PayDex main dual-screen interface showing weekly hours, Shiny Charizard partner, and live take-home pay stats">
</p>

## What it does

- **Three work modes:** switch between **Bi-Weekly** (two different weeks for variable/part-time schedules), **Set Shifts** (a single repeating week with a one-click shift stamper), and **Salary** (annual salary split across weekly, bi-weekly, semi-monthly, or monthly paychecks).
- **Fast hours or exact shift times:** type daily hours across Mon–Sun with `Tab`, or enter start time, end time, and unpaid break minutes—including overnight shifts and inline validation.
- **Real 2026 tax & paystub math:** estimates 2026 IRS federal withholding, separate FICA Social Security and Medicare (with wage caps), income tax for all 50 states + D.C., optional local tax, and itemized New Jersey payroll deductions (**NJ W/T**, **NJ FLI**, **NJ SDI**, and **NJ SUI**).
- **Saveable presets:** save your recurring shift schedules, pin favorites to the right-hand preset grid, and export your stub via **Copy Stub** or **Export CSV**.
- **Full HGSS customization:** pick from **7 PokéGear themes** (Light & Dark), **20 Window Frames**, optional synthesized DS sound effects, and **1,026 partner sprites** (`#000 Payday` plus searchable National Pokédex partners with sleeping, active, and overtime states).
- **Your data stays on your device:** everything saves locally in `localStorage`. There is no account, no database, and no server tracking your pay or hours.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/deductions.jpg" alt="Deductions tab showing itemized Federal, FICA, and New Jersey withholdings with live Ability formula breakdown"><br><sub>Inspect any deduction line to see the exact 2026 rate and annual cap</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/partner-box.png" alt="Partner Box modal with searchable Pokédex roster, Shiny toggle, and sleep preview"><br><sub>Pick from 1,026 partners with Shiny and sleeping/active states</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/pokegear-themes.png" alt="PokéGear theme studio showing 7 selectable DS skins and live Window Frame preview"><br><sub>7 PokéGear themes and 20 classic Window Frames built in CSS/SVG</sub></td>
    <td align="center"><img src="docs/screenshots/options.png" alt="HGSS Options menu for color mode, stacked or wide DS layout, sound SFX, overtime, and frame type"><br><sub>Customize layout, sound effects, overtime rules, and frame styles</sub></td>
  </tr>
</table>

## Use it (or install as an app)

You don't need to install anything—just open **[my-pay-dex.vercel.app](https://my-pay-dex.vercel.app)** in any modern browser.

To run it in its own lightweight desktop or mobile window (no browser tabs):

- **Windows (Edge / Chrome / Brave):** open the site → browser menu (`⋯` / `⋮`) → **Apps** (or **Cast, save, and share**) → **Install this site as an app**, then pin it to your Taskbar.
- **macOS (Safari):** open the site → **File → Add to Dock**.
- **iOS / Android:** open the site → **Share** (or `⋮`) → **Add to Home Screen**.

## How to use it

1. Set your **Hourly rate** (or annual salary), **Work mode**, **State**, and **Filing status** in the **Item** box.
2. Enter your daily hours in **Hours**, or switch to **Shifts** to log start times, end times, and unpaid breaks.
3. Open **Deductions** to view every withholding line—click or hover any row to inspect the formula in the **Ability** box.
4. Click **Save Current as Preset** to store schedules you work often, or use **Copy Stub** / **Export CSV** when you're done.
5. Click your partner sprite to open **Partner Box**, or open **Options** to change your theme, window frame, or layout.

## Good to know

- **Estimates only:** actual paychecks can differ based on pre-tax benefits (401(k), health insurance), W-4/NJ-W4 adjustments, or employer-specific rounding.
- **Per-week FLSA overtime:** in **Bi-Weekly** mode, overtime (`1.5×` over 40h by default) is calculated separately for Week 1 and Week 2 rather than averaged across 80 hours.
- **Online sprites are opt-in:** `#000 Payday` is rendered locally with zero network requests. Enabling **Load online partner art** in Partner Box fetches sprites from GitHub (`raw.githubusercontent.com`), which sends standard request metadata (IP address and requested sprite ID) but never sends any payroll data.
- **Local storage is per browser:** clearing site data or using Incognito mode resets your saved hours and presets.

| 2026 Deduction (NJ Single Example) | Rate | Annual Wage Cap |
| --- | --- | --- |
| Federal W/T | 2026 IRS progressive brackets | Standard deduction ($16,100 Single) |
| FICA Social Security | `6.20%` | `$184,500` |
| FICA Medicare | `1.45%` (+`0.90%` over $200k/$250k) | Uncapped |
| NJ W/T | Official NJ-WT Rate A / Rate B tables | `$1,000` per NJ-W4 allowance |
| NJ Family Leave Ins (FLI) | `0.23%` | `$171,100` |
| NJ SDI (Disability) | `0.19%` | `$171,100` |
| NJ SUI (Unemployment + WF) | `0.425%` | `$44,800` |

---

## For recruiters: how it's built

PayDex is a client-side React + TypeScript application built with Vite and backed by 62 Vitest unit tests. All payroll, shift-parsing, and tax logic lives in pure TypeScript modules decoupled from the UI so every calculation can be verified headless.

**Tech:** React, TypeScript, Vite, Vitest, CSS Custom Properties, inline SVG pixel art, Web Audio API, Vercel.

### The hard parts

**Matching real New Jersey paystubs.** Statutory state income tax brackets don't match what employers actually withhold each paycheck. PayDex implements New Jersey's official **NJ-WT Percentage Method tables** (Rate A and Rate B with configurable NJ-W4 allowances) alongside separate Social Security/Medicare caps and NJ's mandatory employee insurance deductions (**FLI**, **SDI**, and **SUI**) with their 2026 wage caps.

**Bi-weekly overtime without averaging weeks.** Part-time and shift workers often have uneven two-week pay cycles. Under FLSA rules, working 45 hours in Week 1 and 20 hours in Week 2 is 60 regular hours and 5 overtime hours—not 65 regular hours. The timesheet engine evaluates overtime per 7-day workweek, handles overnight shifts crossing midnight, validates break durations, and annualizes bi-weekly cycles at `× 26` while auto-syncing the displayed pay period.

**Authentic DS visuals with zero ripped assets.** All 20 HGSS-inspired Window Frames, 7 PokéGear skins, pixel borders, and the default `#000 Payday` mascot are built with original self-contained CSS and SVG. The Silkscreen pixel font is bundled locally so the app makes zero third-party font requests.

**Privacy and defensive local storage.** Because users enter real wage data, PayDex keeps 100% of state client-side, guards `localStorage` hydration against corrupted or older schemas, sanitizes CSV exports against spreadsheet formula injection, and gates optional Pokédex sprite fetches behind an explicit privacy toggle.

### Testing

- **62 Vitest unit tests** cover overnight shifts, break validation, FLSA per-week overtime, bi-weekly vs. set-shift vs. salary modes, 2026 federal/FICA/state brackets, NJ-WT Rate A/B + NJ FLI/SDI/SUI wage caps, preset CRUD, preference persistence, and partner sprite fallbacks.
- **Browser checks** verify desktop (`Wide`) and mobile (`Stacked`) layouts, all 20 Window Frames, all 7 PokéGear themes, zero network requests while editing hours, and clean export payloads.

### Code map

| File | What it does |
| --- | --- |
| `src/lib/timesheet.ts` | Shift duration parsing, overnight handling, break validation, weekly/overtime totals |
| `src/lib/taxEngine.ts`, `src/lib/stateTaxes.ts` | 2026 Federal, FICA, all 50 states + D.C., NJ-WT tables, and NJ FLI/SDI/SUI caps |
| `src/lib/workModes.ts` | Bi-Weekly, Set Shifts, and Salary cycle calculations and pay-period syncing |
| `src/lib/presets.ts`, `src/lib/preferences.ts` | Validated `localStorage` persistence for custom schedules, themes, and options |
| `src/lib/hgssFrames.ts`, `src/lib/partners.ts`, `src/lib/sound.ts` | 20 CSS/SVG Window Frames, 1,026-partner sprite resolver, Web Audio DS SFX |
| `src/lib/paycheckExports.ts` | Plain-text stub formatter and formula-safe CSV export |
| `src/components/` | Dual-screen HGSS UI (`SkillsScreen`, `TouchScreen`, `SettingsStudio`, `PartnerBox`, `PresetManager`) |

### Run it yourself

Needs Node.js 20+.

```sh
npm install
npm run dev
```

Run the test suite and production build:

```sh
npm test
npm run build
```

## Disclaimer & License

PayDex is an unofficial, non-commercial personal portfolio project inspired by the *Pokémon HeartGold* and *Pokémon SoulSilver* interface. *Pokémon* and related names are trademarks of Nintendo, Creatures Inc., and Game Freak.

All original source code in this repository is published as a portfolio piece for reference. All rights reserved unless otherwise noted.
