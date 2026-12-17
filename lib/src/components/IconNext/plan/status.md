# IconNext: status and handoff

Work-in-progress state of the IconNext rework. The stable description of the mechanism is in [readme.md](readme.md); questions and answers are in [qna.md](qna.md). Update this file at the end of each step so a new session can resume from it.

## Status table (keep current)

| # | Step | Repo | Status |
|---|------|------|--------|
| 0 | POC built (provider, generator, named icons, docs, tests) | welcome-ui | done, committed (`941b8663c`) |
| 1 | [Verify the POC](step-1-verify-poc.md) | welcome-ui | done, `lib/package.json` fix uncommitted |
| 2 | [sideEffects and bundle weight](step-2-side-effects-and-bundle-weight.md) | welcome-ui | done, `lib/package.json` and `lib/src/utils/use-screens.ts` uncommitted |
| 3 | [SSR hydration and streaming (Chrome MCP)](step-3-ssr-hydration-and-streaming.md) | welcome-ui | done, docs SSR section and readme D13 edited, uncommitted |
| 4 | [Name, entry, raw icon names](step-4-naming-entry-and-raw-icon-names.md) | welcome-ui | done, uncommitted: `createIcon` exported (D14, D15); hardcoded `<Icon name="x" />` to `<XIcon />` is a codemod, **not applied yet** (run it when ready, see "Codemod to run") |
| 5 | [Docs and cleanup](step-5-docs-and-cleanup.md) | welcome-ui | todo |
| 6 | [Front proprietary icons](step-6-front-proprietary-icons.md) | front | todo, needs release R1 |
| 7 | [Codemod and migrate apps](step-7-codemod-and-migrate-apps.md) | front, apps | todo, needs release R2 |
| 8 | [Remove Sprite and legacy Icon](step-8-remove-sprite-and-legacy-icon.md) | welcome-ui | todo, after all apps migrated |

Start a new session at the first `todo` row. Nothing is committed in any repo yet (Step 1 commits, after asking for the branch and message).

Older cross-repo plan (same project, earlier numbering, partly superseded by this folder): `front/.plans/sprite-bundle-weight-fix/` (`readme.plan.md` plus Steps 1 to 9). Mapping from its steps to this folder: 1 and 2 = POC (done); 3 = release R1; 4 = Step 6; 5 = release R2; 6 = Step 7; 7 = Step 8; 8 = Step 3; 9 = Steps 2, 4 and 5. That older folder still contains release steps; this folder is the source of truth where they differ.

## Releases needed (not planned as steps)

Releases are done by whoever owns them, outside these plans. A step is blocked until the release it lists is published.

| Release | Content | Needed before |
|---------|---------|---------------|
| R1: welcome-ui minor (v10 line) | `IconNext` entry, per-icon components, `IconNextProvider`, public `createIcon` (Step 4 decision), `sideEffects` (Step 2), `Sprite` marked `@deprecated` in docs and JSDoc | Step 6 |
| R2: front minor | wrapper `@wttj/front/components/wui/Icon` with open and proprietary icons and the provider; old `wui/Sprite` kept | Step 7 |
| R3: apps | no release of ours; each app deploys its migration | Step 8 |
| R4: welcome-ui major | Sprite and legacy `Icon` removed, `IconNext` renamed (Step 8) | after R3 for every app |

welcome-ui releases with release-it (`yarn release`, `yarn release:alpha`); there is no changeset flow. A prerelease (`alpha`) of R1 can be installed in front to test Step 6 before the real release. Front depends on `welcome-ui` 8.5.0 and on alias `welcome-ui-v10` (10.7.0): R1 lands on the v10 line only.

## Verified

- vitest: 5/5 (inline fallback, one symbol per distinct icon, late icon after rerender, `renderToString` with symbols after content, className).
- ESLint clean on touched files.
- Lib build succeeds (after fixing `yarn build:icons` in lib scripts, Step 1). tsc clean, browser check clean, `'use client'` confirmed, fresh install regenerates icons.
- Consumer bundle (esbuild, minified) importing `PlusIcon`, `HeartIcon`, `BellIcon` contains only those 3 icons.
- `curl` of the docs page returns 200 with the provider block.
- Name mapping measured (see Step 7): 223 names map 1:1 to `svg/`, 2 sprite icons have no SVG, 43 `IconName` values are never rendered.
- Duplicate `chart-line` entries removed from `Icon/icons.ts` (one left).

## Step 4 results

- `createIcon` exported from the entry (docs section "Build your own icons", tests with the shared provider). `create-icon.tsx` imports `@/utils/classNames` directly. Verified earlier: vitest, tsc, ESLint.
- Component migration with an additive `IconSource` helper was built and reverted (wrong approach). Hardcoded `<Icon name="x" {...props} />` to `<XIcon {...props} />` is done by a codemod instead, kept unapplied until the apps are ready.
- Codemod checked against a manual migration: byte-identical output on the 27 source files (after `eslint --fix`), idempotent (second run: 0 files), then `tsc -b lib` clean and full lib vitest 353 passed, test updates included (the codemod rewrites them). Then reverted: the tree has no migrated component.
- Gap found: `sparkles` has no SVG in `svg/` (listed as "not unicons" in `Icon/icons.ts`), so Tag `ai`, VariantIcon and Alert `ai` stay on legacy `Icon`. Add `svg/sparkles.svg` in Step 5, then rerun the codemod.
- Test renderer: `lib/tests/index.tsx` now wraps `IconNextProvider` (full suite 353 passed). Two IconNext tests that check the no-provider inline path use the bare RTL render.
- Not seen visually: legacy and IconNext SCSS size classes assumed equal.

## Codemod to run (when ready)

Run once, when apps are ready to take the IconNext components in welcome-ui itself:

```sh
yarn migrate:icons --dry                    # preview: changed files, kept ones, missing SVGs
yarn migrate:icons                          # applies (alias of node scripts/icon-next/migrate-hardcoded-icons.mjs)
yarn eslint --fix lib/src/components --ext .tsx   # sorts the added imports
yarn lint:ts && (cd lib && npx vitest run)
```

- Migrates only literal names (27 files, about 40 sites). Skips `name={prop}`, `icon={<Icon name="x" />}` passthrough, and names without SVG (`sparkles`). Window's `isExpanded ? 'a' : 'b'` ternary is handled.
- The codemod also updates the tests of the components it migrated (Stepper, Toggle, Label, Avatar): `use[href="#x"]` becomes `use[href="#wui-icon-x"]`, only for the names migrated in that component. This works because the test renderer (`lib/tests/index.tsx`) mounts `IconNextProvider` (done in Step 4, harmless before the migration), which prefixes symbol ids with `wui-icon-`. Tests that need the no-provider path use the bare RTL `render` (see `IconNext/index.test.tsx`).
- After running: mention in the PR that icons now need an `IconNextProvider` in the page to share symbols, otherwise each icon renders an inline svg.
- Re-run it after adding `svg/sparkles.svg` (Step 5): it then picks up Tag `ai`.

## Not verified

- The real docs page `/components/icon-next` was not opened in a browser; Step 3 used a temporary page (removed) under the same layout and provider.
- Storybook build, CSS in a real Vite consumer (Step 2 leftovers).
- Step 4 docs section "Build your own icons" is not checked in a browser. The codemod has not been run against a browser check of the migrated components.
- The lib build prints TS errors from unrelated files (theme scripts, Stepper and use-viewport tests, `global`, `fs`/`path`/`url` types). Not confirmed as pre-existing.

## Problems to solve

1. ~~Shared chunk weight~~ Fixed in Step 2: a 3-icon bundle went from 82 KB to 2.3 KB. The shared chunk held the whole `themeVariables` token object, pinned by the module-level breakpoints `reduce` in `lib/src/utils/use-screens.ts`; it is now annotated `/* @__PURE__ */`. `sideEffects` alone does not help. Non-icon file touched: mention in the PR (details in readme.md, "Fix logged").
2. ~~Streaming SSR gap~~ Measured and decided in Step 3 (readme D13): accepted and documented; mitigation is a nested `IconNextProvider` inside the Suspense boundary (verified). Static pages unaffected.
   - Hydration mismatch with a deferred Suspense boundary (server symbols vs empty client store): fixed, sprite no longer reconciled by React (readme D17, `hydration.test.tsx`). Not checked in a real browser or on React 19 yet.
3. ~~No hydration check~~ Done in Step 3: clean in dev and production.
4. **No `WuiProvider` in v10.** The provider is mounted by hand in the website layout. Front must mount it in its own provider wrapper (Step 6).
5. **Components still on the legacy `Icon`.** The codemod `scripts/icon-next/migrate-hardcoded-icons.mjs` replaces hardcoded names by `<XIcon />` (not run yet, see "Codemod to run"). It leaves on `Icon` until the major (Step 8): props typed `IconName` (Alert `icon`, Modal/Drawer `iconName`, Window `icon`, Breadcrumb `icon`, StickyNote `icon`, `Accordion.Icon`, Tabs `icon`, Stamp, VariantIcon, FileUpload, FilePreview `iconName`), exported maps `ICON` (Alert, Toast), JSX passthrough (InputText, Search, Select, `DropdownMenu.Search`), and `sparkles` (no SVG in `svg/`: Tag `ai`, VariantIcon, Alert `ai`).
6. **Client directive.** Confirm `'use client'` is emitted on the built `IconNext` entry (Step 1).
7. **Generated files not committed.** Confirm CI, Storybook and the docs build all run the generator (Step 1).
8. **Missing SVGs.** `lock` and `spinner-alt` render in the old Sprite but have no file in `svg/` (Step 5).
9. **Dead `IconName` values.** 43 names are typed as valid but never rendered (Step 7 lists them).
10. **Other duplicate names in `icons.ts`** (`info-circle`, `apps`, `heart`, ...): check for duplicate key warnings (Step 5).

## Open questions

- ~~Final name and entry~~ Decided in Step 4 (D14): keep `IconNext` through the minor, rename in the major.
- ~~Streaming SSR~~ Decided in Step 3: accept, document, nested provider as mitigation (D13). Revisit only if a real app streams icons in Suspense content.
- ~~Exporting `createIcon`~~ Decided and done in Step 4 (D14): public named export of the `IconNext` entry.
- **Storybook v8 decorator in front.** It mounts the v8 `Sprite`. What should it mount for the v10 icons? (Step 6)
- **Codemod scope.** `name="x"` to `<XIcon />`: handle dynamic names, or only static ones? Current plan: static only, report dynamic ones. (Step 7)
- **Front drift check.** Pre-commit check only, or add a CI hash check as well? (Step 6)

## Cleanup

- Remove POC-only docs examples (`side-by-side`, `dom-stats`, `compare-all`) or move them to an internal page (Step 5).
- `IconsList` (website) renders the old `Icon` only. Render the new components, with the import copied on click (Step 5).
- Keep the generator a plain addition: it knows nothing about front.

## Licensing

welcome-ui ships open icons only. Front's proprietary icons (`front/unicons/`) use the same generator (relative import from a local welcome-ui clone), register in the same provider context, and their generated output is committed in front's git (Step 6).

## Step 3 results (Chrome MCP, temporary page, removed)

- Dev: console clean (no hydration or `useLayoutEffect` warning); symbols match distinct icons (`plus`, `heart`), every `<use>` resolves, no duplicate id.
- Late icon (click): symbol count 2 to 3, no duplicate, icon renders 24x24 (screenshot checked).
- Streaming gap (Slow 3G, dev): streamed `<use>` inserted at 4.0 s, symbol only at hydration (68.1 s); icon blank in between (screenshot checked). Server HTML: symbols block at the start of the document, streamed chunk has `<use href="#wui-icon-heart">` and no symbol.
- Mitigation checked: nested `IconNextProvider` in the Suspense child puts its own symbols block in the streamed chunk (curl of dev and prod); 2 blocks on the page, no duplicate id, clean hydration.
- Production (`next build` + `next start`, export disabled by a temporary env switch, reverted): console clean, symbols and late icon correct.
- The docs site is `output: 'export'`, so `next start` does not run on it and Suspense is resolved at build time there.

## Technical gotchas learned

- `next dev`/`next build` write `website/AGENTS.md` and `website/CLAUDE.md` (untracked). Not part of this work: delete or ignore, do not commit.

- Yarn 4.12 does not run `pre*` hooks. Chain scripts explicitly.
- Lib now has `sideEffects: ["**/*.css"]` (Step 2) but it did not shrink the icon bundle alone. Module-level calls (e.g. a `reduce` over `themeVariables`) pin their data in the shared chunk: keep module scope free of calls. The `/* @__PURE__ */` annotation keeps the barrel `export *` tree-shakeable.
- `addUseClientDirectivePlugin` adds `'use client'` to built entries (to confirm on IconNext, Step 1).
- welcome-ui v10 has no `WuiProvider`: provider is mounted in `website/app/layout.tsx`, and must be mounted in front's wrapper.
- The website layout is a Next App Router server component; docs playground examples render client-side (so `curl` of the page does not show IconNext example output).
- Chrome DevTools MCP failed with "The browser is already running for ... chrome-profile": close the other Chrome using that profile, or use another browser tool.
- `icons/` is generated and git-ignored. Running `npx vitest` directly skips the generator and fails with `Failed to resolve import "./icons"`: run `node scripts/icon-next/generate.mjs` (the `test` script chains it).

## Front facts (for Steps 6 and 7)

- Path: `/Users/isaac.maamouche/dev/wttj/front`.
- Icon sources: `front/unicons/` (`custom`, `line`, `solid`, `wttj`). Current build: `front/scripts/build-sprite.mjs` (with `--prod`/dev split, to be dropped).
- Apps import the wrapper `@wttj/front/components/wui/Icon` (via the `./components/*` export). Front publishes per-file `dist/*.mjs`.
- `ats-frontend` ships the whole sprite: about 228 to 233 KB raw / 71 KB gzip (source: `.fallow` notes). Goal: gone from the entry chunk.
- Front contributors have welcome-ui cloned locally; front's CI does not (hence committed generated output).

## Working rules from the user's global instructions

- Plan mode first before implementation; stay until approved.
- Batch questions in one message with recommended answers.
- Keep reports short: what changed, what was verified, what is open.
- Run only touched-file tests while working; run the full suite once at the end of a step. Do not run production builds to validate unless asked (Steps 1, 2 and 3 ask for them explicitly).
- End each step by suggesting a new session for the next step and update the status table above.

## Review notes (Step 1, thermo-nuclear review)

- No blocker. Fix is 3 one-word script edits.
- Optional simplification, not done: generation is chained in 4 script places (root `start`, `lint:ts`, `build:website`, `postinstall`) plus 3 in lib (`start`, `build`, `test`), and lib has its own `build:icons` alias of the root one. A small Vite plugin (`buildStart`) used by both `vite.config` and the vitest config would drop the 3 lib chains and the lib alias, and would also fix bare `npx vitest` failing without `icons/`. Root chains stay (tsc and Next need `icons/` without Vite). Decide in Step 5 (cleanup).
- Lib `test` regenerates 224 files per invocation, and CI runs `yarn test` once per test file via xargs. Cost is about 1 s each. Same plugin would also fix this if it skips when output is up to date.
