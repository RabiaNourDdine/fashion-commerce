# Interactive preview (browser-only demo)

A clickable version of the store and the admin panel that runs entirely in the browser,
built from the real design system and store components. Sample data lives in the
browser's localStorage. It has no database, no real sign-in and no real 2FA: it is for
the owner to see progress, not a deployment.

Build (after `pnpm install`):

    pnpm preview:build

Output: `tools/preview/dist/` (a static site; open it through any static file server).
