# Step 5 - Docs and cleanup

Repo: welcome-ui. Status: todo.

## Actions
1. Remove POC-only docs examples from `docs/examples/`: `side-by-side.tsx`, `dom-stats.tsx`, `compare-all.tsx`, and their references in `docs/index.mdx` (or move to a clearly named internal page). Keep `overview`, `name` (consumer-built typed map), `sizes`, `color`. Regenerate `website/build-app/examples.js`.
2. (Done: the duplicate `chart-line` entries were removed from `Icon/icons.ts`. `icons.ts` still repeats other names such as `info-circle`, `apps`, `heart`; check the legacy Icon page for remaining duplicate key warnings and dedupe if any show up.)
3. `IconsList` (website): render the new icon components (from the generated barrel) with the import statement copied on click (for example `import { PlusIcon } from 'welcome-ui/IconNext'`). Keep the legacy list until the major.
4. Docs content: update the SSR section with the Step 3 decision, the "Add an icon" section (drop an SVG in `svg/`, nothing else), the "Build your own icons" section if `createIcon` becomes public (Step 4).
5. Add a migration section: `name="x"` to `<XIcon />`, dynamic names via a typed map, link to the codemod (Step 7).
6. Add the 2 SVGs still missing from `svg/` (`lock`, `spinner-alt`, see Step 7) so the 1:1 name mapping is complete.
7. Lint, tsc, vitest, website build, browser check again.

## Done when
- Docs contain only release-quality examples, no React warnings on the Icon and IconNext pages, `IconsList` shows new components.

## Handoff
Next: `step-6-front-proprietary-icons.md` (front repo). It needs a welcome-ui release: see "Releases needed" in `status.md`.
