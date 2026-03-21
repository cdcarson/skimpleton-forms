# skimpleton-forms

A SvelteKit library for form handling.

## Project Structure

- `src/lib/forms/` — library source code (the only thing that ships in `dist`)
- `src/lib/index.ts` — re-exports everything from `src/lib/forms/`
- `src/lib/vitest-examples/` — test examples, not shipped
- `src/routes/demo/` — demo app, not shipped
- `src/demo/` — demo components, aliased as `$demo`, not shipped

## Build & Packaging

- `pnpm run prepack` — builds the library via `svelte-package` and lints with `publint`
- `svelte-package` outputs `src/lib` → `dist`
- `package.json` `files` field excludes test/spec files from the npm package

## Aliases

- `$demo` → `src/demo`
- `skimpleton-forms` → `src/lib/index.js` (for local dogfooding in the demo app)

## Peer Dependencies

- `svelte ^5`
- `@sveltejs/kit ^2`
- `zod ^4`
