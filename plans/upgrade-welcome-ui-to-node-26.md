# Plan: Upgrade welcome-ui to Node 26

**Created**: 2026-12-14
**Branch**: davidjulien/pla-4767-node-26-welcome-ui
**Status**: in-progress
**Gherkin persistence**: plan-file-only

Linear: PLA-4767 (parent PLA-4748). Spec: `pla-4748-node-26-upgrade.md` (other worktree; criteria below copied verbatim).

## Goal

Move welcome-ui's dev tooling and CI from Node 22.14.0 to Node 26 so the PLA-3194 shared yarn security autofix workflow (setup-node on `.tool-versions`, corepack@0.36.0, engines `^22.22.2 || ^24.15.0 || >=26`) can run. Node 26 = **26.15.0** (newest `cimg/node` tag on Docker Hub today, 2026-12-14; installed locally via asdf). Scope rule (user decision): only Node-upgrade changes; no unrelated bumps, refactors or CI hardening.

## Acceptance Criteria

- [ ] AC-5.1: `.tool-versions` (22.14.0) and the CircleCI image (`cimg/node:22.14.0`) use Node 26. Any Dockerfile or `setup-node` reference does too.
- [ ] AC-5.2: The package `engines` fields are checked. Any change to published `engines` is listed in the PR description with its effect on consumers. The decision on whether to change them is made by the user in the repo session (see Ambiguity Log, D-3).
- [ ] AC-5.3: CI passes on Node 26, including the library build.
- [ ] AC-5.4: The PR is separate from `welcome-ui#3408`.

## Findings (read from the repo)

- `.tool-versions`: `nodejs 22.14.0`. `.circleci/config.yml`: `nodejs_base_image` default `cimg/node:22.14.0`, used by the `nodejs` executor (all jobs); `cache_version: v8`; one `machine` executor `docker_builder` (ubuntu-2204, VM Node, no pin).
- **Engines**: none in root, `lib/package.json` (published `welcome-ui` 10.7.8) or `website/package.json`. No `.nvmrc`, no Dockerfile, no `setup-node` (`.github/workflows` has no Node setup). Root `@types/node` pinned `22.14.0`.
- **Corepack**: `cimg/node:26.15.0` has Node v26.15.0 / npm 11.21.3 but no `corepack` (Node 25+ dropped it), so CircleCI `setup_yarn` (`corepack enable` + `prepare yarn@4.7.0`) would fail. The image ships yarn 1.22.22, which defers to `yarnPath: .yarn/releases/yarn-4.12.0.cjs` in `.yarnrc.yml`. wk-front (Node 26) and welcome-jobs-front (PLA-4749) install no corepack and call yarn directly. **User decision: match them; remove the corepack lines instead of installing corepack.**
- `docker_builder` is an unused executor definition (no job references it); left untouched, mentioned in the PR.
- `lib/vite.config.ts` has `retry: 3`, which hides flakiness; verification uses `--retry=0` (CLI only, no committed change). `scripts/` tests run in the node env with no root vitest config (jsdom localStorage risk applies to lib only).
- Runner: vitest ^4.0.18 + jsdom ^26 (lib), vitest at root for `scripts/`. Risk: Node 25+ experimental global `localStorage` shadowing jsdom's.
- Release: release-it, CircleCI `npm install -g npm@^11.5.1`, `npm publish` (OIDC). No changesets; conventional commits + release-it, so no changeset entry needed.
- Consumers' Node: wttj-front 20.19.0, front 22.15.0, b2b-front 22.16.0, ats-frontend 24.22.2, wk-front 26.13.1.

## Decisions (user, this session)

- **D-3 / AC-5.2**: leave published engines untouched. None exist, so there is no consumer effect; dev tooling only.
- **@types/node**: bump to Node 26 types (26.x).
- **D-9**: CircleCI machine-executor job (`docker_builder`) untouched, mentioned in the PR.
- Stance (decision-defaults): scope = minimal upgrade-only; auto-merge-vs-direct = normal PR, no merge by me.

## Slices

### Slice 1: Run welcome-ui on Node 26

**Depends-on:** none
**Files:** `.tool-versions`, `.circleci/config.yml`, `package.json`, `yarn.lock`, `lib/vite.config.ts`, `plans/upgrade-welcome-ui-to-node-26.md`

**Behavior:**

```gherkin
Feature: welcome-ui toolchain on Node 26

  Scenario: Tooling pins Node 26
    # Still passes if: the unused docker_builder executor keeps the VM's own Node
    Given the repository's Node pins
    When .tool-versions and the CircleCI executor image are read
    Then both name Node 26.15.0
    And no other file outside yarn.lock, CHANGELOG and loader.json contains 22.14
    And the CI log of the checkout job prints node v26.15.0 and yarn 4.12.0 without corepack

  Scenario: Lint, tests and library build pass on Node 26
    # Still passes if: yarn build:website is dropped from CI
    Given `node --version` prints v26.15.0
    When yarn lint, test (retry 0), test:scripts, build and build:website are run, locally and in CI
    Then each exits 0 with zero lib test failures and no localStorage TypeError

  Scenario: Cached Node 22 modules are not restored
    # Still passes if: yarn.lock alone would have invalidated the cache
    Given the CircleCI cache_version was bumped to v9
    When the first CI run restores caches
    Then the checkout job logs a cache miss for the v9 key and runs a full yarn install

  Scenario: Published packages impose no new Node requirement
    # Still passes if: lib/package.json gains an engines field in an unrelated file
    Given the base branch's package.json files declare no engines
    When the PR diff of all package.json files is inspected
    Then the only change is root devDependency @types/node and no engines key exists

  Scenario: PR contains only Node-upgrade changes
    # Still passes if: the lockfile gains @types/node 26's undici-types transitive
    Given the branch is cut from main
    When the changed files are listed
    Then they are limited to .tool-versions, .circleci/config.yml, package.json, yarn.lock, lib/vite.config.ts (only if needed) and the plan file
    And none of #3408's files are included
```

**Steps:**

#### Step 1.1: Pin Node 26.15.0 in .tool-versions and CircleCI, bump cache_version

**Complexity**: trivial
**IMPLEMENT**: `.tool-versions` nodejs 26.15.0; `nodejs_base_image` default `cimg/node:26.15.0`; `setup_yarn` drops the `corepack enable` / `corepack prepare yarn@4.7.0` lines (Node 26 has no corepack; bare `yarn` runs the committed 4.12.0 via `yarnPath`) and keeps `yarn --version`; `cache_version` v8 -> v9 (cache key has no Node version; kept as belt-and-braces so Node 22 modules are never restored)
**TEST**: grep confirms no `22.14` left outside lockfile/CHANGELOG/loader.json (unrelated); `circleci config validate` (mandatory); CI log shows `node --version` v26.15.0 and a cache miss for the v9 key
**REFACTOR**: none needed (config-only); confirm nothing else references the old pin
**Files**: `.tool-versions`, `.circleci/config.yml`
**Covers**: AC-5.1
**Commit**: `chore: upgrade Node to 26.15.0 [PLA-4767]`

#### Step 1.2: Bump @types/node to 26.x

**Complexity**: standard
**IMPLEMENT**: root `@types/node` 22.14.0 -> highest 26.x (`npm view @types/node@26 version`; user decision, no AC); `yarn install`
**TEST**: `yarn lint:ts` and tests pass; fix only type errors this bump causes
**REFACTOR**: confirm lockfile diff only touches @types/node (and its undici-types dep); if more changes, justify each or stop
**Files**: `package.json`, `yarn.lock`
**Covers**: AC-5.3
**Commit**: `chore(deps): bump @types/node to 26 [PLA-4767]`

#### Step 1.3: Verify on Node 26 locally; fix Node 26 breakage only

**Complexity**: standard
**IMPLEMENT**: with Node 26.15.0 run `yarn install`, `yarn lint`, `yarn test` (lib), `yarn test:scripts`, `yarn build`, `yarn build:website`; run lib tests with `--retry=0` twice for flakiness (config has `retry: 3`; CLI override only). Run yarn locally via the committed release only (no corepack) and confirm `yarn --version` = 4.12.0. If and only if lib tests fail with the localStorage error, confirm `node --no-experimental-webstorage --version` works, then add `test.execArgv: ['--no-experimental-webstorage']` to `lib/vite.config.ts`. If `test:scripts` fails, pass the flag in that script rather than creating a config. If a dependency breaks, bump only it and list it in the PR. After the commands run `git status` and `yarn install --immutable`; revert incidental changes (e.g. prettier --write from lint:mdx)
**TEST**: all commands exit 0 on Node 26; command/exit-code table goes in the PR
**REFACTOR**: remove any speculative workaround that was not needed
**Files**: `lib/vite.config.ts`
**Covers**: AC-5.3
**Commit**: `fix(tests): disable experimental webstorage on Node 26 [PLA-4767]` (only if needed)

#### Step 1.4: Branch, PR and engines record

**Complexity**: trivial
**IMPLEMENT**: PR (separate from #3408) with description listing: engines found (none) and consumer effect (none), D-3 decision, machine-executor `docker_builder` left unchanged, cimg choice, no changeset needed, local verification results
**TEST**: CircleCI green on Node 26 (incl. website build). PR body checklist: engines=none and consumer effect=none (consumers on Node 20/22/24/26 get no install constraint), D-3 decision, `docker_builder` unused/untouched, cimg tag 26.15.0, removal of corepack lines, @types/node bump, cache bump, verification table, #3408 linked as unrelated; `git diff main -- '**/package.json'` shows only @types/node; branch cut from main, diff has none of #3408's files; release path (npm 11 / OIDC publish) not exercised in PR CI
**REFACTOR**: n/a
**Files**: `plans/upgrade-welcome-ui-to-node-26.md`
**Covers**: AC-5.2, AC-5.4
**Commit**: `chore: remove plan [PLA-4767]` (git rm after review gate and PR open)

## Parallelization

```mermaid
graph TD
  S1[Slice 1]
```

| Wave | Slices (parallel) |
|------|-------------------|
| 1 | 1 |

## Complexity Classification

Per step above (trivial/standard).

## Pre-PR Quality Gate

- [ ] All tests pass on Node 26
- [ ] Type check passes
- [ ] Linter passes
- [ ] Library + website build pass
- [ ] `/dev-team:code-review` passes
- [ ] PR description records engines / machine-executor / cimg choice

## Risks & Open Questions

- `docker_builder` machine executor is defined but unused; out of scope (D-9), flagged in PR.
- Corepack not bundled on Node 26: its lines are removed (matches wk-front / welcome-jobs-front). Risk: if bare `yarn` in the image does not resolve to 4.12.0 in CI, fall back to `node .yarn/releases/yarn-*.cjs` like wk-front.
- Third-party deps (rollup/vite plugins, sass, jsdom) may break on Node 26; surfaced by Step 1.3 and fixed minimally.
- `cimg/node:26.15.0` exists (verified on Docker Hub); the sibling repo used 26.14.0 earlier.
- Cache bump v8 -> v9 forces one cold CI run.

## Build Progress

### Slices (grouped by wave)

#### Wave 1
- [ ] Slice 1: Run welcome-ui on Node 26
  - [x] Step 1.1: Pin Node 26.15.0 in .tool-versions and CircleCI, bump cache_version
  - [x] Step 1.2: Bump @types/node to 26.x
  - [x] Step 1.3: Verify on Node 26 locally; fix Node 26 breakage only
  - [ ] Step 1.4: Branch, PR and engines record

## Plan Review Summary

Plan tier: standard — reviewers: Acceptance, Design (UX skipped — no UI surface; Parallelization skipped — single-slice plan). Both returned needs-revision with warnings only (no blockers); all addressed above: corepack missing on Node 26 (verified, fix added), no root vitest config, `retry: 3` masking flakiness, verification commands mutating the tree, `docker_builder` unused, observable CI Node check, cache scenario, engines/scope scenarios, localStorage flag check, PR-body checklist. Later decision: corepack removed rather than installed (matches sibling repos). Not adopted: a lib/dist before/after comparison (disproportionate for a toolchain bump).

## Approval

Approved 2026-12-14 by Claude, on the user's instruction ("if you say it's good, approve") after two review rounds and the user's decisions on D-3, @types/node and removing corepack.
