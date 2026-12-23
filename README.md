# ShopBench

A client-side **Technical CAD Cut-List & Lumber Optimizer** for woodworkers, cabinetmakers, and DIY builders. Runs 100% in the browser with zero backend or account required.

**Live Site:** https://michaelrussell4.github.io/shop-bench/

## Features

- **2D Sheet Goods Optimizer (`src/optimizer/guillotine2d.ts`)**
  - Pure TypeScript multi-heuristic guillotine packer comparing **Best Short Side Fit (BSSF)**, **Best Area Fit (BAF)**, and **Best Long Side Fit (BLSF)** across sort orders and split axes, automatically selecting the lowest-waste, lowest-sheet-count layout.
  - Configurable **saw blade kerf** (default `1/8"` / `3.2 mm`).
  - Per-part **grain-direction lock** preventing 90° rotation, with grain indicator arrows on the SVG diagram.
  - Multiple stock sheets (`48" × 96"` Plywood, `49" × 97"` MDF, `60" × 60"` Baltic Birch, `1/4"` Backer Ply, or custom) with unit pricing and quantity limits.
  - Quantity multiplier, custom part labels, and optional **edge-banding markers** (`T` / `B` / `L` / `R`).
  - Interactive **Cut Sequence & Rip List** checklist derived directly from each sheet's guillotine splits — hover to highlight the cut line on the blueprint SVG.

- **1D Linear Lumber Optimizer (`src/optimizer/linear1d.ts`)**
  - Compares **First-Fit Decreasing (FFD)** and **Best-Fit Decreasing (BFD)** for dimensional lumber (`2×4`, `2×6`, `1×6`, etc. across 8', 10', 12', or custom lengths).
  - Accounts for saw kerf between every adjacent cut, separates **usable offcuts** from scrap via a configurable threshold, and calculates board count and material cost.

- **Imperial Fractional & Metric Units (`src/utils/units.ts`)**
  - Parses `"23 3/4"`, `"23-3/4"`, `"1/8"`, `23.75`, `"2'"`, `"2' 6 1/2\""`, `"600mm"`, and `"1.2m"`.
  - Formats cleanly to nearest `1/16"` or `1/32"` (reduced fractions) or metric `mm`.

- **Starter Project Presets, Persistence & Printing**
  - 1-click presets: **Classic Bookshelf**, **Garage Workbench**, **Shop Storage Cabinet**.
  - Automatic `localStorage` persistence, JSON export/import modal, and crisp ink-friendly `@media print` shop-floor cut sheets with checklists.

- **Theme Support**
  - Crisp drafting paper light mode and blueprint-navy dark mode respecting OS preferences with manual override via `<meta name="color-scheme">` and `light-dark()`.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test          # Runs Vitest unit tests (guillotine2d, linear1d, units)
npm run typecheck # Runs TypeScript strict check
npm run build     # Typechecks and builds production bundle into dist/
```

## Tech Stack

- Vite 7 + React 19 + TypeScript 5.8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Lucide Icons (`lucide-react`)
- Vitest
