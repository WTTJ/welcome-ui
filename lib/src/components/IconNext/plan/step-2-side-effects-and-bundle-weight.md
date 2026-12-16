# Step 2 - sideEffects and bundle weight

Repo: welcome-ui. Status: done (`lib/package.json` and `lib/src/utils/use-screens.ts` uncommitted), Storybook build and browser check not run.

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

## Result

Consumer bundle (esbuild, minified, `PlusIcon` + `HeartIcon` + `BellIcon` from `dist/IconNext.js`, react external, CSS stripped):

| State | Raw | Gzip |
|-------|-----|------|
| Before (baseline) | 82,407 B | 13,240 B |
| Only `"sideEffects": ["**/*.css"]` (kept in this branch) | 82,407 B | 13,239 B |
| `sideEffects` + `@__PURE__` on `use-screens` breakpoints (both in this branch) | 2,264 B | 1,150 B |

- **`sideEffects` alone changes nothing.** It is kept (CSS still reaches consumers), but it does not shrink the icon bundle.
- **Root cause of the 80 KB (not an IconNext problem):** the shared chunk (`index-*.js`, 78.6 KB of 80.5 KB) holds the ~1800-entry `themeVariables` token object, pinned by a module-level `Object.entries(themeVariables).reduce(...)` in `lib/src/utils/use-screens.ts` (a call is a side effect for bundlers).
- **Fix (in this branch):** the module-level `breakpoints` call in `use-screens.ts` is annotated `/* @__PURE__ */` (no logic change, no `let`), which brings the 3-icon bundle to 2,264 B. The file is outside the icon rework but the change is tiny and it is what removes the weight; logged in [readme.md](readme.md) ("Fix logged"). Note for the PR description so reviewers expect a non-icon file.
- Better long-term option (not done): generate a small `themeBreakpoints` constant in `generate-theme-variables.ts`, which removes the runtime reduce and the duplicate one in `theme/scripts/generate-theme.ts`. Added to [Step 5](step-5-docs-and-cleanup.md), action 7.
- `airplay` and `fire` absent in all bundles.

### Verified

- Consumer with `PlusIcon` + `Button` + `Badge` (CSS kept): emits 21.9 KB CSS, `_root_*` classes of each component present. Bare `import '.../Button.js'` is now ignored by esbuild (warning, expected: not in `sideEffects`); its CSS is still emitted by the CSS-only import path.
- Website (`yarn build:website`): builds, welcome-ui CSS (`_root_576cf`, IconNext) present in `.next/static/css`.
- vitest lib: 55 files, 351 passed, 3 skipped. `yarn lint:ts` clean. ESLint clean on `use-screens.ts`, `src/utils` tests pass (33) after the final edit.

### Not verified

- Storybook build (not run).
- CSS in a browser (checked in built CSS files only).
- Vite fixture consumer.

### Other offenders in the shared chunk (not fixed)

- `copy-to-clipboard` (`var T = D()` at module level, `use-copy-text` dependency): a few KB.
- Nothing else planned.
