# Step 8 - Remove Sprite and the legacy Icon

Repo: welcome-ui. Status: todo. Only after every consumer migrated (Step 7). This is a breaking change: see "Releases needed" in `status.md`.

## Actions
1. Confirm no internal or external consumer still imports `Sprite` or `Icon name` (grep the org repos, check front and apps).
2. Delete `Sprite`, the legacy `Icon` and its icon data (`Icon/icons.ts`, `Icon/Sprite.tsx`, docs, stories, tests).
3. Rename `IconNext` to `Icon` (Step 4 decision): entry, docs route, class names (`iconNextClasses`), `IconNext*` type names, provider name if wanted. Keep a table old name to new name.
4. Components that accepted a raw `IconName` now accept only icon components. Remove the old prop path.
5. Write the upgrade notes (codemod link, `IconNextProvider` mount, removed `Sprite`) for whoever publishes the major.

## Done when
- The repo has no reference to `Sprite` or the string icon API, upgrade notes written.
