# IconNext: Q&A

Questions asked while designing IconNext and the answers given, in the order they came up. Decision ids (D1, D2, ...) refer to the "Design decisions" table in [readme.md](readme.md). Current status and open work: [status.md](status.md).

**Q. Why is `Sprite` heavy, and what are the fix scenarios?**
A. It ships every icon in one bundle (about 233 KB raw / 71 KB gzip in `ats-frontend`). Scenarios were evaluated with pros, cons, effort and impact; the rejected ones were removed from the plan.

**Q. Consumers pick icon names at runtime, so we need an `IconName` type. What makes the name a dynamic string?**
A. Anything not known statically: API data, CMS values, props from a parent, lookups by key. Those cannot be tree-shaken by `name="x"`. Resolution: consumers build a typed map of components themselves.

**Q. Can we accept a brief flash and have both `<Icon name={name} />` and a map?**
A. That was the lazy `name` design. It was later dropped (D4) because it leaves SSR holes and a flash.

**Q. How would `<Icon icon={InfoCircle} />` work?**
A. An icon is a data object (`{id, viewBox, body}`) imported statically. The component renders it, so unused icons are dropped. Later evolved into one named component per icon (D1).

**Q. How do we add new SVG icons, and what about licensing?**
A. Drop the SVG and the generator produces the module. Licensed icons stay in front, never in welcome-ui (D7).

**Q. Can front import welcome-ui and extend the icon map?**
A. Yes, via the same generator and a shared `createIcon` and context, so proprietary and open icons register in one provider. Whether `createIcon` becomes a public export is open (Step 4).

**Q. Where does the script live, and do we need a CLI?**
A. In welcome-ui, with an alias in `package.json`. Contributors build from the repo locally. A CLI is too big for the scope.

**Q. Which front option?**
A. Front is an internal lib and always has both repos installed, so the relative-import approach was chosen.

**Q. What release order?**
A. Minor first, then major (D8).

**Q. What does `defineIcon` do?**
A. It was the early helper that wrapped an icon definition. It became the internal `createIcon`.

**Q. In the old `useEffect`, isn't the `isCancelled` flag reset to false on every run?**
A. Yes, each effect run gets its own flag, which is the intended cleanup pattern. That whole lazy path has since been removed.

**Q. Why would the name change, and why rerender?**
A. A dynamic `name` triggers a new async load, and the component must rerender when it resolves. That is part of the lazy design that was dropped.

**Q. Why is an object better than svg for icons?**
A. Data lets the provider emit one `<symbol>` per icon and render a tiny `<use>` per instance. An svg component is opaque and repeats its markup per instance (D2).

**Q. What is needed to work out of the box with SSR?**
A. Complete symbols in the server HTML. A collector provider that renders after children does this (D3). Trade-offs: the provider must be mounted, and streaming Suspense content has a gap.

**Q. Why are icons tree-shakeable, and what is the benefit of lazy loading?**
A. Per-icon modules with static imports are removed by the bundler when unused. Lazy loading adds a network request per icon and SSR/flash problems for little extra gain, so it was dropped.

**Q. Can we use `const` plus `satisfies` instead of `as const satisfies`?**
A. Yes. Decision D6.

**Q. Should we keep svg then? Collector provider instead of the registry? Drop lazy loading? Drop `as const`?**
A. Yes to all four. The provider replaces the registry logic in the icon code.

**Q. Can the svg stay the source for the whole lib build lifecycle?**
A. Yes. Generation is chained into every dev, build and test entry (D5).

**Q. Give examples of icons appearing later, and where does the store live?**
A. Lazy routes, modals, fetched data, conditional UI. The store lives in the provider (`useState(createIconStore)`), per mount, not at module level (D3).

**Q. Doesn't `name="x"` give us tree-shaking? Can we do `<InfoCircleIcon />` instead?**
A. No, a string cannot be tree-shaken. Yes, named components can, so that became D1.

**Q. Kill `icon:add`, and use named components with no exported core `<Icon icon>`?**
A. Done (D1, D5).

**Q. (Rejected plan) Kill the SVG to components step entirely.**
A. I explained that svgr components cannot feed a shared symbols provider. I had earlier wrongly claimed svgr removes the provider while also fixing DOM weight; I corrected that.

**Q. Doesn't the collector provider already solve the repeated markup cost of option B?**
A. Yes, for generated data modules. It does not solve it for opaque svgr components, which is why option B (svgr) loses.

**Q. Keep the svg-to-ts logic and document why it is better.**
A. Done: see the docs page section and D2.

**Q. Where are we, how is welcome-ui, what's done, what's left?**
A. The welcome-ui side is built and uncommitted. Not verified: browser check and `tsc`. Open: `sideEffects`, naming and entry, hydration test, streaming gap, raw `IconName` components, doc cleanup, front, codemod, releases.

**Q. How does the provider work?**
A. Per-provider store; icons register during render and render `<use>`; the layout effect calls `notifyIfChanged`; `SpriteNext` renders one hidden symbols block after children; fallback inline `<svg>` without a provider.

**Q. What about licensed icons from front's sprite?**
A. They stay in front, built with the same generator and the shared `createIcon` and provider (Step 6). Not built yet. Their generated output is committed in front's git, so front's CI never needs welcome-ui sources.

**Q. What does `store.notifyIfChanged()` do?**
A. It tells React that icons were registered since the last notification. `register` runs during render and cannot notify (React forbids updating another component while rendering), so it only bumps a version counter. The layout effect then calls the function: if `version` differs from `notifiedVersion` it calls every listener once, which makes `SpriteNext` re-read `getSnapshot()` and add the new `<symbol>` before paint. Otherwise it does nothing, so 10 icons registered in one pass cause one re-render. It never runs on the server (`useEffect` branch, and `SpriteNext` already reads the filled `Map`).

**Q. Why is `IconDefinition` in its own file?**
A. It is a type shared by `store.ts`, `provider.tsx`, `create-icon.tsx` and the `index.tsx` re-export. Defining it in one of them would make the others import a file they otherwise do not depend on, and could create a cycle (`create-icon` imports the context from `provider`, `provider` imports the store). `types.ts` holds the component prop types, a different concern. The file is type-only, so it adds nothing to a bundle. Its comment was updated to the current design (`createIcon({...})`, prefix added by `getSymbolId`).

**Q. Is `getSnapshot()` used only by React's sync hook?**
A. Yes. `provider.tsx` is the only caller: `useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)` (client and server snapshots are the same function). It is public on the store only because the hook needs it. Its version cache exists because React calls it on every render and compares with `Object.is`: rebuilding the array each call would loop or warn.

**Q. In `IconNextProvider`, why do we call `createIconStore` in `useState`?**
A. `useState(createIconStore)` passes the function as a lazy initializer, so React builds one store on the first render and keeps it across re-renders. A new store per render would lose the registered icons and change the context value, which would re-render every icon and resubscribe `useSyncExternalStore`. It is per provider instance and not module-level, so server requests do not leak icons into each other, welcome-ui v8 and v10 do not share state, and each test gets its own store. `useMemo` is only a hint (React may drop the value) and `useRef(createIconStore())` would call the factory on every render. Strict Mode calls the initializer twice in dev and keeps one result; harmless because creating a store has no side effects.

**Q. Step 6: does front's CI need welcome-ui's generator script? What if the dev runs it and pushes the output?**
A. Only if CI generates the icons. Front contributors have welcome-ui cloned locally, so the generator runs on their machine (`yarn icons:generate`, relative import of `svgToIconModule`) and the generated modules are committed to front. CI, release and consumers then need only the npm package `welcome-ui-v10` (for `createIcon`). The cost is drift when `unicons/` changes without a regenerate; a pre-commit check in front covers it (Step 6).

**Q. Do the old `Icon name` values map 1:1 to the new icon names?**
A. Measured: 223 map 1:1 to `svg/`. `lock` and `spinner-alt` render in the old Sprite but have no SVG yet (to add). 43 names in `icons.ts` are typed as valid `IconName` but are not in the Sprite, so they never rendered. Details in Step 7.
