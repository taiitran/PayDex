# PAYDEX

PAYDEX is a browser-based paycheck estimator with an original pixel-art interface inspired by handheld games.

- Estimate hourly or salaried pay with weekly and bi-weekly schedules, overtime, and an itemized 2026 tax breakdown.
- Save schedule presets, copy a paycheck summary, or export a CSV.
- Customize the interface with 20 Window Frames, seven PokéGear themes, and a partner picker.

## Local setup

With Node.js and npm installed, run:

```sh
npm ci
npm run dev
```

Use `npm test` to run the tests and `npm run build` to create a production build in `dist/`.

## Privacy and disclaimers

PAYDEX stores schedules, settings, and presets in your browser. Online partner art is optional and off by default. Enabling it requests sprites from the public PokéAPI sprite collection on GitHub. The Window Frames and theme previews use original CSS and SVG bundled with the app.

PAYDEX is an unofficial, non-commercial fan tribute. It is unaffiliated with and unendorsed by Nintendo, Game Freak, Creatures, or The Pokémon Company. Pokémon names and marks belong to their respective owners.

Paychecks and withholding figures are estimates. Actual payroll results may differ.
