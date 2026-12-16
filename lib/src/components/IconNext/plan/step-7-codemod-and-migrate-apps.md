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
   - Remove `<Sprite />` mounts when no `Icon name` remains.
4. Run on `ats-frontend` first, review the diff, fix dynamic names by hand. Mount `IconNextProvider` once at the app root, or rely on front's provider wrapper.
5. Rebuild `ats-frontend`. Confirm the entry chunk no longer contains the sprite (about 228 KB raw / 71 KB gzip, from the `.fallow` notes) and unused proprietary icons are absent. Record before and after sizes here.
6. Check SSR apps: server HTML contains symbols once, no hydration warnings (same MCP checks as Step 3).
7. Repeat for the other apps.

## Done when
- No app mounts `<Sprite />` or uses `Icon name`, `ats-frontend` bundle shrink measured, dead-name usages resolved.

## Handoff
Next: `step-8-remove-sprite-and-legacy-icon.md`.
