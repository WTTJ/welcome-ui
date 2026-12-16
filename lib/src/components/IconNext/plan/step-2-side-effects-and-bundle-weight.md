# Step 2 - sideEffects and bundle weight

Repo: welcome-ui. Status: todo.

## Problem
A consumer bundle importing 3 icons (`PlusIcon`, `HeartIcon`, `BellIcon`) from `dist/IconNext.js` contains only those 3 icons (verified), but still weighs about 80 KB. The weight is the shared `index-*.js` utils chunk that every welcome-ui component pulls. `lib/package.json` has no `sideEffects` field, so bundlers keep the whole chunk.

## Actions
1. Add `"sideEffects": ["**/*.css"]` (adjust to the real CSS outputs in `lib/dist`) to `lib/package.json`.
2. Rebuild the lib. Re-run the consumer check: minified esbuild bundle of a file importing the 3 icons from `dist/IconNext.js`. Record size before and after, and check `airplay` and `fire` are still absent.
3. Verify nothing relied on side effects: CSS modules import still works in a consumer (Vite and Next), global style injection, and `iconNextClasses`. Run welcome-ui tests, Storybook build and the website build.
4. If the chunk stays big, inspect what the shared chunk contains (`esbuild --analyze` or source-map-explorer) and list the offenders in this file. Do not refactor the whole lib here; open a separate ticket.

## Risks
- `sideEffects` too narrow breaks CSS in consumers (styles missing). Test with a real consumer (website or a Vite fixture) in the browser, not only a bundle size.

## Done when
- `sideEffects` merged, measured sizes (before/after) written here, CSS verified in a real consumer.

## Handoff
Next: `step-3-ssr-hydration-and-streaming.md`.
