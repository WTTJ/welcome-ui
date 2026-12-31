# Step 6 - Front: proprietary icons and provider wrapper

Repo: `front` (`@wttj/front`, at `/Users/isaac.maamouche/dev/wttj/front`). Status: todo.
Needs a published welcome-ui (v10 line) that contains the IconNext entry and a public `createIcon` (see "Releases needed" in `status.md`).

Licensing rule: proprietary icons never enter welcome-ui. The welcome-ui generator knows nothing about front.

## Decision: generated output is committed in front
Front contributors always have welcome-ui cloned locally; front's CI and release pipeline do not need to. So:
- A contributor runs the generator locally when `unicons/` changes (`yarn generate:icons` in front). It imports `svgToIconModule` from the sibling clone by relative path (`../welcome-ui/scripts/icon-next/svg-to-icon.mjs`).
- The generated modules are **committed to front's git**. CI, release and every consumer build never run the generator and never need the welcome-ui sources. Only the npm package `welcome-ui-v10` is needed, for `createIcon`.
- Drift risk (SVG changed, output not regenerated). Mitigation, recommended: a husky pre-commit step in front that fails when a staged `unicons/**` file has no matching staged change in the generated folder. This needs no welcome-ui code. Optional extra: the generator writes a content hash of `unicons/` into the output, and a small standalone CI script recompares it.
- Generated files carry a header comment `generated, do not edit, run yarn generate:icons`.

## Known facts about front
- Icon SVG sources: `front/unicons/` (subfolders `custom`, `line`, `solid`, `wttj`).
- Current sprite build: `front/scripts/build-sprite.mjs` with a `--prod`/dev split. To be dropped.
- Wrapper path used by apps: `@wttj/front/components/wui/Icon` (via the `./components/*` export pattern). Old `wui/Sprite` is to be removed.
- Front build output: per-file `dist/*.mjs`.
- Dependencies: `welcome-ui` 8.5.0 and alias `welcome-ui-v10` (10.7.0).

## Actions
1. Bump `welcome-ui-v10` to the version that contains IconNext and public `createIcon`.
2. Add `yarn generate:icons`: reads `unicons/`, uses `svgToIconModule` (relative import, local only), writes one module per SVG plus a barrel into front (for example `src/components/wui/Icon/icons/`), importing `createIcon` from `welcome-ui-v10/...` so icons share the provider context. Same name rules as welcome-ui (`toExportName`).
3. Name collisions: proprietary vs open icon export names (same PascalCase). The generator fails on a collision; decide the suffix or namespace rule.
4. Commit the generated output. Add the pre-commit drift check.
5. Wrapper `@wttj/front/components/wui/Icon`: re-export the open welcome-ui icons, the proprietary icons and the provider. Icons must work with no provider (inline fallback).
6. Mount `IconNextProvider` in front's provider wrapper. Decide what the Storybook v8 decorator does (it mounts the v8 `Sprite` today).
7. Verify front build: one module per icon, `sideEffects` declared in `package.json`, the `./components/*` export resolves nested paths such as `components/wui/Icon/icons`. Add an explicit export if not.
8. Keep `wui/Sprite` and `build-sprite.mjs` until the apps are migrated (Step 7), then delete them together with the `--prod` split.

## Done when
- Front builds in CI without welcome-ui sources, a consumer importing one proprietary icon ships only that icon, icons render with and without provider, Storybook works.

## Handoff
Next: `step-7-codemod-and-migrate-apps.md`.
