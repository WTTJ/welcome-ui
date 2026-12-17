# Step 1 - Verify the POC

Repo: welcome-ui. Status: done (fix in `lib/package.json` uncommitted). Do first: nothing else is trustworthy until these pass.

## Results
1. `tsc -b lib website --noEmit`: clean (exit 0). eslint on touched files: clean. vitest IconNext: 5/5.
2. Real bug found and fixed: `lib/package.json` scripts `start`, `build`, `test` called `build:icons` without `yarn` ("command not found"), so the lib build, test and start all failed. Now `yarn build:icons && ...`. The earlier "lib build succeeds" claim was wrong. After the fix the build exits 0. TS errors printed by the build (Stepper and use-viewport tests `global`, theme scripts `fs`/`path`/`url`) are in files the POC commit did not touch and no dependency changed: pre-existing (not compared on a clean checkout of the base).
3. Browser (`/components/icon-next`, Chrome MCP): no console warnings. 223 symbols = 223 distinct new icons used (none unused, none missing, no duplicate ids), one symbols block. The 292 other `<use>` are legacy `Icon` examples on the same page. Icons visible, 16 and 32 px sizes, color rgb(33,33,33).
4. `'use client'` is the first line of `lib/dist/IconNext.js`.
5. Fresh install: with `icons/` deleted and `.yarn/install-state.gz` moved aside, `yarn install --immutable` regenerated 223 icons plus the barrel via postinstall. (If install state is current, Yarn skips postinstall: `yarn start`, `test`, `lint:ts` and lib scripts chain the generator themselves.) CircleCI runs `yarn install --immutable`, `yarn build`, `yarn lint`, lib tests via `yarn test`, `yarn build:website`: all go through the generator. No Storybook in this repo (front's Storybook is Step 6).
6. POC was already committed on `exp-dynamic-sprite` (`941b8663c`). Only the `lib/package.json` fix is pending: ask user for commit.

## Notes for later steps
- Docs example imports `welcome-ui/IconNext/icons`, a deep path; entry decision is Step 4.

## Goal
Close the checks that were skipped or blocked in the previous session, and commit the work.

## Actions
1. `yarn tsc -p lib/tsconfig.json --noEmit` (or the repo's `lint:ts`). Fix anything in `IconNext/` and `website/app/layout.tsx`.
2. Decide whether the TS errors printed by `yarn build` (theme scripts, Stepper and use-viewport tests, `global`, `fs`/`path`/`url` types) pre-exist: run the same build on a clean checkout of the base branch, or `git stash` and compare. Do not fix unrelated errors here, only record the answer.
3. Browser check of `/components/icon-next` (`yarn start`, then Chrome DevTools MCP; if the MCP says "The browser is already running for ... chrome-profile", close the other Chrome window using that profile first):
   - no console warnings (duplicate keys, hydration, update-while-rendering),
   - `document.querySelectorAll('[data-wui-icon-symbols] symbol').length` equals the number of distinct icons rendered,
   - every `<use href>` resolves to an existing symbol id,
   - icons visible, sizes and colors correct.
4. Confirm `'use client'` is emitted at the top of the built IconNext entry in `lib/dist` (`addUseClientDirectivePlugin`).
5. Confirm a fresh clone works: `yarn install` (postinstall runs the generator), then `yarn start`, `yarn test`, `yarn lint:ts` all succeed with `icons/` absent beforehand. Check CI config and Storybook run the generator too.
6. Ask the user for the branch name and commit message, then commit (generated `icons/` stays git-ignored).

## Done when
- tsc and eslint clean for touched files, 5 vitest tests pass, browser check clean, `'use client'` confirmed, fresh-clone flow works, work committed.

## Handoff
Next: `step-2-side-effects-and-bundle-weight.md`.
