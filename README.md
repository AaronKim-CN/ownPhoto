# OwnPhoto

OwnPhoto is a privacy-first personal photo library demo built with React, TypeScript, Vite, Tailwind CSS, and Lucide icons.

## Run locally

```bash
pnpm install
pnpm dev
```

Create a production build with `pnpm build`.

## Demo capabilities

- Searchable and sortable photo gallery with three grid densities
- Multi-selection, favorites, albums, upload simulation, and trash recovery
- Full-screen keyboard-accessible photo viewer and metadata panel
- Responsive collapsible navigation
- Simulated Amazon S3 connection status and storage usage
- Demo state persistence in browser local storage

The data access boundary lives in `src/data/photos.ts`, making it straightforward to replace the demo store with an S3-backed implementation later. The storage connection shown in the interface is simulated and does not use or request credentials.
