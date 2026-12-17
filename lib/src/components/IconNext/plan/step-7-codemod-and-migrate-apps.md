# Step 7 - Codemod and app migration

Repos: `front`, then apps (`ats-frontend` and others). Status: todo.
Needs the front version from Step 6 (see "Releases needed" in `status.md`).

## Name mapping, already measured
Compared `Icon/icons.ts` (268 distinct names) and the old `Sprite.tsx` (225 symbols) with `IconNext/svg/` (223 files):

| Group | Count | Meaning |
|-------|-------|---------|
| In `Sprite.tsx` and `svg/` | 223 | 1:1 mapping, `toExportName(name)` is safe |
| In `Sprite.tsx` but no svg | 2 | `lock`, `spinner-alt`: render today, would be lost. Add the SVGs to `svg/` before the codemod |
| In `icons.ts` but not in `Sprite.tsx` | 43 | Typed as valid `IconName` but never rendered (blank today). Dead names |

Dead names: `arrows-merge-v`, `resize-handle`, `sliders-v-alt`, `move-arrow`, `flag`, `clipboard-check`, `pin`, `user-search`, `birthday-cake`, `bunting-flags`, `certified`, `screen-share`, `stop-screen-share`, `cast`, `cast-connected`, `cast-unavailable`, `playlist`, `crown`, `industry`, `fingerprint`, `flag-solid`, `handshake`, `hashtag`, `leaf`, `masonry`, `masonry-plus`, `sparkles`, `sofa`, `quote`, `heading`, `heading-1` to `heading-6`, `npm`, `pinterest`, `stackoverflow`, `twitch`, `xing`, `zapier`, `medium`.

(Front's proprietary names come from its own sprite and are not in this table; repeat the diff against `front/unicons/` in Step 6.)

## Actions
1. Add the 2 missing SVGs (`lock`, `spinner-alt`) to welcome-ui `svg/`, or confirm they are not used by any app (grep the apps first).
2. Grep the apps for the 43 dead names. If an app uses one, it is a latent bug (blank icon): decide add the SVG or remove the usage. Unused: nothing to do.
3. Write the codemod (jscodeshift or ts-morph) in front `scripts/`:
   - `<Icon name="plus" />` becomes `<PlusIcon />`, keeping `size`, `className`, `aria-*`; add the import from `@wttj/front/components/wui/Icon`.
   - Name mapping through the same `toExportName` rule. Names with no matching icon are reported, never rewritten.
   - Dynamic names (`name={variable}`) are not rewritten. Report them for manual migration with a consumer-built typed map `satisfies Record<string, IconNextComponent>`.
   - Do not remove `<Sprite />` mounts. Report them only (see "Keep `Sprite` during the mixed migration").
4. Run on `ats-frontend` first, review the diff, fix dynamic names by hand. Mount `IconNextProvider` once at the app root, or rely on front's provider wrapper.
5. Rebuild `ats-frontend`. Confirm app-level `Icon name` uses are gone and unused proprietary icons are absent. The sprite stays in the entry chunk until Step 8, so the 228 KB raw / 71 KB gzip saving (from the `.fallow` notes) is not expected here. Record the size after Step 7 and the projected saving after Step 8.
6. Check SSR apps: server HTML contains symbols once, no hydration warnings (same MCP checks as Step 3).
7. Repeat for the other apps.

## Keep `Sprite` during the mixed migration
Removing app-level `Icon name` uses does not make `Sprite` unused. Alert, Modal, Drawer, Window, Breadcrumb, Tabs, FileUpload and others keep the legacy `Icon` path until the major (`status.md` problem 5, Step 8). Removing `<Sprite />` now leaves those icons blank.

- The codemod never removes `<Sprite />`.
- Remove a `<Sprite />` mount only when all transitive legacy uses are gone: welcome-ui components (the list in `status.md` problem 5) and front's own wrappers and components. Until then keep it.
- The mount is removed in Step 8, with the major that drops the legacy dependencies.
- Before the codemod finishes, grep each app and front for remaining `Icon name`, `IconName` props and the `ICON` maps. Record what keeps the sprite alive.

## Done when
- No app uses `Icon name` in its own code, dead-name usages resolved, `ats-frontend` size after Step 7 recorded, and the list of transitive legacy consumers still needing `Sprite` written here.
- `<Sprite />` mounts are still in place.

## Handoff
Next: `step-8-remove-sprite-and-legacy-icon.md`. Step 8 removes `Sprite` once the transitive legacy uses listed above are gone.
