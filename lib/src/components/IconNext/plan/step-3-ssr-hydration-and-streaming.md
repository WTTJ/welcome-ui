# Step 3 - SSR hydration and streaming, checked in a real browser

Repo: welcome-ui. Status: done (results in status.md, decision D13 in readme.md).

## Background
`IconNextProvider` renders `{children}` then `<SpriteNext/>`, so synchronous `renderToString` output is complete (unit tested with vitest). Not checked: hydration in a real browser, and streaming SSR. These checks run in Chrome through the Chrome DevTools MCP, against the docs website (Next App Router, server rendered).

## Setup
- `yarn start` (website). If the MCP fails with "The browser is already running for ... chrome-profile", close the other Chrome window using that profile first.
- Add a temporary page under `website/app/` (not committed) with three blocks, each wrapped in `IconNextProvider` through the layout:
  1. icons rendered in the initial HTML,
  2. a client component that renders a late icon after a button click,
  3. a `<Suspense>` boundary around an async server component (delayed by about 2 s) that renders an icon, to force a streamed chunk.

## Checks (run with the MCP: `navigate_page`, `list_console_messages`, `evaluate_script`, `take_screenshot`)
1. **Server HTML**: `evaluate_script` on `document.documentElement.outerHTML` fetched without JS (or `curl`): one `<symbol>` per distinct icon in blocks 1 and 3's shell, symbols block placed after the content.
2. **Hydration**: after load, `list_console_messages` shows no "Hydration failed", "did not match", `useLayoutEffect` or "update a component while rendering" messages.
3. **Symbol count**: `document.querySelectorAll('[data-wui-icon-symbols] symbol').length` equals the number of distinct icons, and every `<use href>` resolves to an existing id (script comparing the two sets).
4. **Late icon**: click the button, the new symbol appears, count increases by exactly one, no duplicate id, the icon is visible (screenshot).
5. **Streaming gap**: load with the network throttled (`emulate`), take a screenshot before the delayed chunk arrives and after. Record whether the streamed icon is blank in between.
6. **Strict Mode / dev vs production**: repeat checks 2 and 3 in `next build && next start` (hydration messages differ in production).

## Decide (streaming)
Use check 5 to choose one:
- **Accept and document**: blank icon in streamed content until hydration. Cheapest.
- **Nested provider scope**: the app wraps Suspense content in its own `IconNextProvider`, which renders its own symbols block inside the streamed chunk.
- **Symbols per chunk**: render a symbols block inside each Suspense boundary automatically. More complex, duplicates symbols.
Choose from the measurement, then record the decision in `readme.md` (design decisions) and in the docs page SSR section. Remove the temporary page.

## Done when
- Checks 1 to 4 and 6 pass with no console warnings, check 5 recorded with screenshots, streaming decision written down, temporary page removed.

## Handoff
Next: `step-4-naming-entry-and-raw-icon-names.md`.
