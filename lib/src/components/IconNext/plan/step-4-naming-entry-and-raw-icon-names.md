# Step 4 - Final name, entry, and components taking a raw icon name

Repo: welcome-ui. Status: done, uncommitted. Action 1 (D14, D15) applied. Actions 2 to 4: no dual API; hardcoded `<Icon name="x" />` to `<XIcon />` is the codemod `scripts/icon-next/migrate-hardcoded-icons.mjs` (`yarn icons:migrate`), verified, not applied yet: run it when ready (status.md, "Codemod to run"). Components with an `IconName` prop stay on the legacy `Icon` until the major.

## Decisions needed (recommended answer first)
1. **Final entry.** POC is `welcome-ui/IconNext`. Options: keep `IconNext` through the minor and rename at the major, or publish as `welcome-ui/Icon` now with legacy `Icon` moved. Recommendation: keep `IconNext` for the minor (no break), rename to `Icon` in the major (Step 8).
2. **Export `createIcon`.** Front's proprietary icons need the same factory and context. Recommendation: export `createIcon` and `IconNextContext`-related types from a clearly named subpath (`welcome-ui/IconNext` named export `createIcon`), documented as "for design-system extension libraries". Alternative: front copies the factory, which duplicates the context and breaks the shared provider, so reject it.
3. **Provider mount.** v10 has no `WuiProvider`. Recommendation: no change in welcome-ui, apps mount `IconNextProvider` themselves; front's wrapper mounts it for them.

## Actions
1. Apply decisions 1 and 2. If `createIcon` becomes public, add it to the entry exports, add a docs section "Build your own icons", and keep its type `IconDefinition` public.
2. List welcome-ui components that take a raw `IconName` string (grep for `IconName`, `<Icon name=`, `icon="..."` props across `lib/src/components`). For each, decide: accept an icon component (`icon={PlusIcon}`), or accept a node.
3. Migrate those components additively: accept both the old `IconName` and an `IconNextComponent`. Keep old behavior until the major.
4. Tests and stories for each migrated component.

## Done when
- Decisions recorded in the readme, `createIcon` export decided and tested, migrated components accept icon components, old API still works.

## Handoff
Next: `step-5-docs-and-cleanup.md`. The `createIcon` decision gates Step 6 (front cannot share the provider context without it): it is part of the welcome-ui minor listed in "Releases needed" in `status.md`.
