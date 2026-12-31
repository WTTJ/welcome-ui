# IconNext

Per-icon components that replace the monolithic `Sprite` and `<Icon name="x" />`. Icons are tree-shakeable, and an optional provider shares one SVG `<symbol>` per distinct icon so the DOM stays small and SSR output is complete.

```tsx
import { IconNextProvider, PlusIcon } from 'welcome-ui/IconNext'

<IconNextProvider>
  <PlusIcon size="lg" />
</IconNextProvider>
```

Status: proof of concept in welcome-ui. For what is done, what is open and how to resume, see [status.md](status.md).

## Why

`Sprite` ships every icon in one bundle. Consumers such as `ats-frontend` carry about 233 KB raw / 71 KB gzip of icons whether they use them or not. IconNext makes icons tree-shakeable and keeps DOM weight low.

### Gain example: 3 icons

Consumer bundle (esbuild, minified, `PlusIcon` + `HeartIcon` + `BellIcon` imported from `lib/dist/IconNext.js`, react external, CSS stripped). `airplay`, `fire` and every other icon are absent from the output.

| | Raw | Gzip |
|---|-----|------|
| Sprite today (`ats-frontend`, all icons) | about 233 KB | about 71 KB |
| IconNext, 3 icons, before the `use-screens` fix | 82.4 KB | 13.2 KB |
| IconNext, 3 icons, with the `use-screens` fix (this branch) | 2.3 KB | 1.2 KB |

The icons themselves weigh about 1.8 KB. See [Step 2](step-2-side-effects-and-bundle-weight.md).

### Fix logged: pure-annotated breakpoints in `use-screens.ts`

- **Problem.** The 82 KB was not icon weight. Every welcome-ui entry imports a shared chunk (`index-*.js`, 78.6 KB). That chunk contained the whole `themeVariables` token object (about 1,800 CSS-variable entries), so even a 3-icon consumer paid for it.
- **How the tokens got into an icon bundle.** `create-icon.tsx` imports `classNames` from the `@/utils` barrel (`utils/index.ts`, which re-exports `classNames`, `use-screens`, `use-copy-text`, `use-viewport`, ...). Almost every component does the same (124 files import `@/utils`, 2 import `@/utils/classNames`), so Rollup puts the barrel's modules into one shared chunk, `index-*.js`. The 3-icon consumer needs only `classNames`, but the chunk also holds `use-screens` and the token object it reads. The consumer's bundler drops an unused export only if the code behind it is provably pure, and the next point shows it was not.
- **Cause.** `lib/src/utils/use-screens.ts` built `breakpoints` at module level with `Object.entries(themeVariables).reduce(...)`. A top-level call counts as a side effect, so bundlers cannot prove `themeVariables` is unused and keep it. The `sideEffects` field in `package.json` does not help here: it concerns whole modules, not a call inside a module that is kept anyway.
- **Fix.** One annotation: `const breakpoints = /* @__PURE__ */ Object.entries(themeVariables).reduce(...)`. It tells bundlers the call has no side effect, so the whole expression (and `themeVariables`) is dropped when `breakpoints` is unused. No `let`, no lazy helper, no per-call cost; the value is still computed once at load when `useScreens` is used. Public API and behavior are unchanged. (A lazy memoized function gives the same size but needs a mutable `let`.)
- **Effect.** Token object is dropped from consumers that do not call `useScreens` (the 3-icon bundle: 82,407 B to 2,264 B raw, 13,240 B to 1,150 B gzip). Components that use it (Swiper, `useBreakpoint`) still pay for the tokens, as before.
- **Rule to keep.** No calls at module scope in lib code that touches large data (tokens, icon maps): wrap it in a function, or annotate `/* @__PURE__ */`.

## What is built

- **One named component per icon**: `<PlusIcon size="lg" />`. No `name` prop, no lazy loading, no loader map. The core `<Icon icon={...} />` is not exported (internal `createIcon` only).
- **SVG is the only hand-made source**: drop a file in `svg/`. `scripts/icon-next/generate.mjs` turns each SVG into `icons/<name>.ts` (`/* @__PURE__ */ createIcon({ id, viewBox, body })`) plus an `icons/index.ts` barrel. Generated files are git-ignored.
- **Generation is automatic**: chained from root `postinstall`, `start`, `build:website`, `lint:ts` and from lib `start`, `build`, `test` (Yarn 4 does not run `pre*` hooks). No `icon:add` command, nobody edits generated files.
- **Generator checks**: normalizes `currentColor`, rejects hard-coded colors outside the whitelist, rejects backticks and `${` in paths, throws on a leading-digit name.
- **`IconNextProvider`** (optional collector) mounted in `website/app/layout.tsx`.
- **Docs** at `/components/icon-next`, 5 unit tests in `index.test.tsx`.

## Behaviors

### Without a provider
Each icon renders its own inline `<svg viewBox>` with the path markup. Works in an ErrorBoundary, in tests, and for third parties. Costs DOM weight (markup repeated per instance).

### With a provider
1. The provider creates a store once (`useState(createIconStore)`), not at module level. No cross-request leak on the server, no clash between welcome-ui v8 and v10.
2. Each icon calls `store.register(definition)` during render (idempotent) and renders `<svg><use href="#wui-icon-<id>" /></svg>`.
3. A layout effect calls `store.notifyIfChanged()` (`useEffect` on the server, `useLayoutEffect` on the client). Notifying listeners during render is forbidden by React, so notification is deferred to the effect.
4. The provider renders `{children}` then `<SpriteNext />`. `SpriteNext` renders one hidden `<svg data-wui-icon-symbols aria-hidden>` holding one `<symbol id="wui-icon-<id>">` per distinct icon. The symbols are an html string frozen at the first render (D17); later icons are appended by a layout effect.
5. The block is hidden with `position:absolute; width:0; height:0; overflow:hidden`, not `display:none`, which breaks `<use>` references in some browsers.

Consequences:
- **SSR**: children render before `SpriteNext`, so a synchronous `renderToString` output contains every symbol.
- **Late icons** (lazy routes, modals, fetched data): added on the client; the symbol appears before paint.
- **DOM weight**: 9 instances of 3 distinct icons hold 750 characters of markup instead of 2250.
- **Ids** are prefixed `wui-icon-` so symbols never clash with other ids on the page.

### Dynamic names
No `name` prop. Consumers build a typed map of components:
`const icons = { info: InfoCircleIcon } satisfies Record<string, IconNextComponent>`. Tree-shaking comes only from static imports.

### Why generated TS modules and not svgr
svgr emits an opaque component that renders its own `<svg>`, so the provider cannot share symbols. A module exposing `{ id, viewBox, body }` is data: the provider emits one `<symbol>` per icon, SSR works from a string, and no consumer needs an SVG plugin. Also typed and checked at build time.

## Data flow, step by step

### 1. Build time: SVG to modules

```mermaid
flowchart LR
    A["svg/plus.svg<br/>(only hand-made source)"] --> B["generate.mjs<br/>(postinstall, start, build, test, lint:ts)"]
    B --> C["svgToIconModule<br/>JSDOM parse, currentColor whitelist,<br/>reject backtick and ${"]
    C --> D["icons/plus.ts<br/>export const PlusIcon = /* @__PURE__ */ createIcon({ id, viewBox, body })"]
    B --> E["icons/index.ts<br/>barrel, named exports"]
    E --> F["IconNext/index.tsx<br/>export * from './icons'"]
    F --> G["consumer: import { PlusIcon }<br/>unused icons dropped by the bundler"]
```

### 2. Runtime with a provider (client)

```mermaid
sequenceDiagram
    participant App
    participant Provider as IconNextProvider
    participant Store as store (per provider)
    participant Icon as PlusIcon (createIcon)
    participant Symbols as SpriteNext
    participant DOM

    App->>Provider: render
    Provider->>Store: useState(createIconStore), once
    Provider->>Icon: render children (context = store)
    Icon->>Store: register(definition), during render, idempotent
    Icon->>DOM: svg > use href="#wui-icon-plus"
    Provider->>Symbols: render after children
    Symbols->>Store: frozen html at first render, then subscribe + append missing symbols
    Symbols->>DOM: hidden svg > symbol#wui-icon-plus (one per distinct icon)
    Icon->>Store: notifyIfChanged(), in layout effect (before paint)
    Store-->>Symbols: notify, version++ if something new
```

### 3. Variants of the same flow

**No provider** (ErrorBoundary, tests, third parties): no store, no register, no effect. Markup is repeated per instance.

```mermaid
flowchart LR
    I["PlusIcon render"] --> Q{"store in context?"}
    Q -- no --> F["inline svg viewBox + body<br/>(markup repeated per instance)"]
    Q -- yes --> R["register + svg > use"]
```

**SSR then hydration:** children register before the symbols block renders, so the server HTML is complete. Hydration test status: see `status.md`.

```mermaid
sequenceDiagram
    participant Server
    participant HTML
    participant Client
    Server->>Server: render children, register() for every icon
    Server->>Server: render SpriteNext last, store already complete
    Server->>HTML: content + one symbol per distinct icon
    Note over Server: layout effect is useEffect on the server, never runs in renderToString
    HTML->>Client: hydrateRoot, same tree
    Client->>Client: first render must equal server HTML
    Client->>Client: effects run, notifyIfChanged() finds nothing new, no re-render
```

**Late icon** (lazy route, modal, fetched data): symbol added before paint, so no blank icon on the client.

```mermaid
sequenceDiagram
    participant Icon as new icon
    participant Store
    participant Symbols as SpriteNext
    Icon->>Store: register(definition), new id in the Map
    Icon->>Store: notifyIfChanged() in layout effect
    Store->>Store: version++
    Store-->>Symbols: notify subscribers
    Symbols->>Symbols: re-render, add symbol before paint
```

**Streaming SSR gap:** an icon in a Suspense boundary that resolves after the first chunk. Open decision: see `status.md`.

```mermaid
sequenceDiagram
    participant Server
    participant Browser
    Server->>Browser: shell chunk with symbols block (icons seen so far)
    Server->>Browser: later chunk: use href="#wui-icon-x", no symbol for x
    Note over Browser: icon x blank
    Browser->>Browser: hydration registers x, symbol added, icon appears
```

### 4. What ends up in the DOM

```html
<!-- children, one tiny node per instance -->
<svg class="..."><use href="#wui-icon-plus"></use></svg>
<svg class="..."><use href="#wui-icon-plus"></use></svg>

<!-- after the children, once per distinct icon -->
<svg aria-hidden="true" data-wui-icon-symbols
     style="position:absolute;width:0;height:0;overflow:hidden">
  <symbol id="wui-icon-plus" viewBox="0 0 24 24"><path d="..."/></symbol>
</svg>
```

9 instances of 3 distinct icons: 750 characters of drawing markup instead of 2250 inline.

## Design decisions

| # | Decision | Justification |
|---|----------|---------------|
| D1 | Public API is one named component per icon: `<InfoCircleIcon size="lg" />`. Core `<Icon icon={...}/>` is not exported (whether `createIcon` becomes public for front is tracked in `status.md`). | `name="x"` with a string cannot be tree-shaken: the bundler cannot know which icons are used. A static named import can. A named component also removes the need for an `IconName` type and a loader map. |
| D2 | SVG is the only hand-made source, turned into generated TS modules `{id, viewBox, body}` (not svgr components). | The provider needs icon data to emit one shared `<symbol>` per icon. An svgr component is opaque and renders its own `<svg>`, so symbols cannot be shared. Plain TS also needs no bundler plugin, works in vitest, Storybook and every consumer, renders on the server, and the generator rejects bad input at build time. |
| D3 | SSR via an optional collector provider (`IconNextProvider`) holding a per-provider store. Without it each icon renders an inline `<svg>`. | The lazy/registry design only worked client-side (holes and flash on SSR). A collector that renders symbols after children yields complete `renderToString` output. Per-provider (not module-level) state avoids cross-request leaks and v8/v10 clashes. The fallback keeps icons working in ErrorBoundaries, tests and third-party trees, and lets the provider be adopted incrementally. |
| D4 | No lazy loading, no `name` prop, no loader map, no `createIcon(extraLoaders)`. Dynamic names use a consumer-built typed map. | Lazy loading caused the SSR holes and the flash, and tree-shaking comes from static imports anyway. Consumers who choose names at runtime build `{ info: InfoCircleIcon } satisfies Record<string, IconNextComponent>`, which stays tree-shakeable. |
| D5 | No `icon:add` script and no manual generate command. Adding an icon means dropping an SVG in `svg/`. | Fewer steps and no generated file to edit. Generation is chained into `postinstall`, `start`, `build`, `test`, `lint:ts` because Yarn 4 does not run `pre*` hooks. Generated output is git-ignored. |
| D6 | No `as const`; use `satisfies`. | `satisfies` checks the shape without widening or freezing literals; user preference. |
| D7 | welcome-ui ships open icons only. Front's proprietary icons use the same generator, imported by relative path. The generator knows nothing about front. | Licensing: proprietary icons must never land in the open-source repo. The generator stays a plain addition. Front always has both repos cloned and installed, so a relative import is acceptable and a separate CLI is too big for the scope. |
| D8 | Rollout: welcome-ui minor, then front, then apps (codemod `name="x"` to `<XIcon />`), then a welcome-ui major removing `Sprite` and the legacy `Icon`. | The minor breaks nothing (legacy `Icon` and `Sprite` stay). The major lands only after every consumer migrated. |
| D9 | `IconNextProvider` is mounted in `website/app/layout.tsx` for now. | welcome-ui v10 has no `WuiProvider` to mount it into. Front's wrapper must mount it too. |
| D10 | Hidden symbols block uses `position:absolute;width:0;height:0;overflow:hidden`. | `display:none` breaks `<use>` references in some browsers. |
| D11 | Store: `register` during render (idempotent), `notifyIfChanged` in a layout effect. The sprite does not use `useSyncExternalStore`: its symbols are an html string frozen at the first render, completed append-only by `appendMissingSymbols` from a layout effect and a store subscription. | React forbids notifying listeners during render. The effect makes late icons appear before paint. A React-rendered sprite mismatched when a Suspense boundary was still dehydrated at sprite hydration: the server HTML held the boundary's symbols, the client store was empty, React removed them (D17). |
| D12 | Icon modules are marked `/* @__PURE__ */ createIcon(...)`. | The lib has no `sideEffects` field, and the mark keeps the barrel `export *` tree-shakeable. |
| D13 | Streaming SSR gap is accepted and documented, with an opt-in mitigation: wrap Suspense content in its own `IconNextProvider`. No automatic per-chunk symbols. | Measured in Chrome (Step 3): the symbols block is sent in the first chunk; an icon in a later Suspense chunk has a `<use>` with no symbol and is blank until hydration (dev, Slow 3G: `<use>` at 4.0 s, symbol at 68.1 s, hydration at 68.1 s). A nested provider puts its own symbols block in the streamed chunk: the icon renders at once, no duplicate id warning, hydration clean in dev and production. Static pages (the docs site is `output: 'export'`) are not affected. Automatic per-chunk blocks would need the provider to hook into Suspense, which React does not expose. |
| D14 | Entry stays `welcome-ui/IconNext` for the whole minor; rename to `Icon` in the major (Step 8). `createIcon` is public (named export of the entry, with `IconDefinition`); the context is not exported. | Renaming now would break the legacy `Icon`. Front's proprietary icons must share the provider context, so they need the real factory (copying it would duplicate the context). `createIcon` and `IconNextProvider` already share the context internally. |
| D15 | Apps mount `IconNextProvider` themselves (no `WuiProvider` in v10); front's wrapper mounts it for them. Icons render inline without a provider. | No welcome-ui change needed. |
| D16 | Components using the legacy `Icon` with a hardcoded name are migrated by a codemod (`scripts/icon-next/migrate-hardcoded-icons.mjs`, `yarn migrate:icons`), run once when ready, not by hand and not with a dual API. Components with an `IconName` prop keep the legacy `Icon` until the major (Step 8). | A dual API (`IconName \| IconNextComponent` plus a helper) was built and rejected. Replacing `<Icon name="x" {...props} />` by `<XIcon {...props} />` is mechanical, so a codemod verified against a manual migration (identical output, idempotent) is safer than a long hand edit and can be rerun after adding missing SVGs (`sparkles`). |
| D17 | Sprite symbols are not reconciled by React: frozen `dangerouslySetInnerHTML` + `suppressHydrationWarning`, missing symbols appended imperatively, never removed. Covered by `hydration.test.tsx`. | A deferred (dehydrated) Suspense boundary registers its icons after the sprite hydrates. The old store-driven sprite rendered fewer symbols than the server and caused a hydration mismatch (whole root client-rendered in the test). Alternatives rejected: serializing icon bodies into the page (duplicates markup, needs a script per provider), deferring sprite hydration (React has no API for it). |

## File map (welcome-ui)

All under `lib/src/components/IconNext/` unless noted.

| Path | Role |
|------|------|
| `icon-definition.ts` | `IconDefinition { body, id, viewBox }` |
| `store.ts` | `createIconStore()` returns `{ getIcons, notifyIfChanged, register, subscribe }`; one `hasUnnotifiedIcons` flag |
| `symbols.ts` | `getSymbolId`, `getSymbolsHtml`, `appendMissingSymbols` (html string and append-only DOM sync) |
| `sprite-next.tsx` | `SpriteNext`: frozen html + layout effect sync (D17), `useSyncSymbols` |
| `provider.tsx` | `IconNextContext`, `IconNextProvider` |
| `create-icon.tsx` | `createIcon(definition)`: forwardRef component; register in render, notifyIfChanged in isomorphic layout effect; inline fallback without store; `displayName = Icon(<id>)` |
| `types.ts` | `IconNextOptions` (size), `IconNextProps`, `IconNextComponent` |
| `index.tsx` | exports: `IconDefinition` (type), `iconNextClasses`, `export * from './icons'`, `IconNextProvider`, `IconNextComponent`, `IconNextProps` |
| `icons/*.ts`, `icons/index.ts` | GENERATED (223 icons), git-ignored |
| `svg/*.svg` | 223 sources, the only hand-made input |
| `icon-next.module.scss` | size/color classes |
| `index.test.tsx` | 5 vitest tests |
| `docs/index.mdx`, `docs/examples/*` | docs page `/components/icon-next` (`overview`, `name`, `sizes`, `color`, `side-by-side`, `compare-all`, `dom-stats`) |
| `plan/` | this folder |
| `scripts/icon-next/svg-to-icon.mjs` (repo root) | `toExportName(name)` (PascalCase + `Icon`, throws on leading digit), `svgToIconModule` (JSDOM parse, currentColor whitelist, template literal safety, emits `/* @__PURE__ */ createIcon({...})`) |
| `scripts/icon-next/generate.mjs` (repo root) | reads `svg/`, writes `icons/<name>.ts` and `icons/index.ts` |
| `package.json` (root) | `postinstall` = `husky install && yarn build:icons`; generator also chained in `lint:ts`, `start`, `build:website`; `build:icons` is the entry |
| `lib/package.json` | `start`, `build`, `test` prefixed with `node ../scripts/icon-next/generate.mjs &&` |
| `.gitignore` | `/lib/src/components/IconNext/icons/` |
| `website/app/layout.tsx` | wraps body content in `<IconNextProvider>` (from `@/components/IconNext`) |
| `website/build-app/examples.js` | regenerated examples index |

## Commands

- Generate icons: runs automatically (`postinstall`, `lint:ts`, `start`, `build`, `test`); manual entry `yarn build:icons`.
- Migrate hardcoded `<Icon name="x" />` in welcome-ui components (once, when ready): `yarn migrate:icons --dry`, then `yarn migrate:icons`, `eslint --fix` (see status.md, "Codemod to run").
- Tests: `yarn test` (from `lib/`, chains the generator) or `yarn vitest run src/components/IconNext`. The direct form skips icon generation: if `icons/` is missing (for example after `yarn install --ignore-scripts`), run `yarn build:icons` first or icon imports fail to resolve.
- Lint: `npx eslint lib/src/components/IconNext scripts/icon-next website/app/layout.tsx --max-warnings 0`.
- Types: `yarn lint:ts` (chains the generator) or `yarn tsc -p lib/tsconfig.json --noEmit`. The direct form skips generation: run `yarn build:icons` first if `icons/` is missing.
- Dev docs: `yarn start` (website at `/components/icon-next`).
- Build lib: `yarn build` (in `lib/`).
- Consumer bundle check: esbuild (minified) on a file importing `PlusIcon`, `HeartIcon`, `BellIcon` from `lib/dist/IconNext.js`; confirm `airplay` and `fire` absent.

## Plan folder

- [status.md](status.md): status table, releases needed, verification state, open problems and questions, handoff notes.
- [qna.md](qna.md): questions asked during the design and the answers.
- `step-1-*.md` to `step-8-*.md`: one plan per remaining step (see the table in `status.md`). Releases are not steps; `status.md` lists which steps need one.
