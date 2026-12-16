/**
 * An icon is plain data: no React, no side effect.
 * Every icon lives in its own generated module (`export const PlusIcon = createIcon({ … })`,
 * where `createIcon` takes an `IconDefinition`) so a bundler only keeps the ones that are imported.
 */
export type IconDefinition = {
  /** inner markup of the <symbol> (and of the inline <svg> when there is no provider) */
  body: string
  /** also used as the <symbol> id (prefixed by `getSymbolId` in provider.tsx) */
  id: string
  viewBox: string
}
