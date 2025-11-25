# God Like Weekly Planner

Executive-themed starter app for creating and exporting weekly planners. Built with React + Vite + TypeScript.

Features

- Week grid with per-day task items (starter components).
- Export the planner as PNG or PDF (uses `html2canvas` + `jsPDF`).
- Light / Dark theme toggle (persisted to `localStorage`).
- Executive visual theme: navy + gold palette, subtle logo and animations.

Quick start (macOS, zsh)

```bash
# install dependencies
npm install

# start dev server (Vite will choose an available port)
npm run dev

# build for production
npm run build

# preview production build
npm run preview

# lint and format
npm run lint
npm run format
```

Project layout

- `index.html` — Vite entry
- `src/main.tsx` — React mount
- `src/App.tsx` — App root (brand, export UI, theme toggle)
- `src/components/` — UI components (WeeklyPlanner, DayColumn, TaskItem)
- `src/assets/zeus-logo.svg` — standalone SVG logo used in header
- `src/utils/export.ts` — export utilities (`exportToPNG`, `exportToPDF`)

Notes & Usage

- Theme: use the header toggle to switch between light and dark themes. The choice is persisted and will be captured in exported assets.
- Export: enter a filename, then click "Export PNG" or "Export PDF". A small spinner shows progress while exporting.
- Print/export styling: the app uses DOM styles captured by `html2canvas`; exported PDFs include the active theme colors.

Development

- This is a starter scaffold. Next logical improvements:
	- Add persistent storage for planner data (e.g., `localStorage` or sync to a backend).
	- Add add/edit/delete task UI and drag-and-drop between days.
	- Add unit tests with Vitest and component tests with React Testing Library.

License: MIT
