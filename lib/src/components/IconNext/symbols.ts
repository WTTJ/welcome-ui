import type { IconDefinition } from './icon-definition'

/** prefix avoids clashes with the legacy sprite ids and with other welcome-ui copies */
export const getSymbolId = (icon: Pick<IconDefinition, 'id'>) => `wui-icon-${icon.id}`

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

export const getSymbolsHtml = (icons: IconDefinition[]) =>
  icons
    .map(
      icon =>
        `<symbol id="${escapeAttribute(getSymbolId(icon))}" viewBox="${escapeAttribute(icon.viewBox)}">${icon.body}</symbol>`
    )
    .join('')

/** adds the symbols the sprite does not have yet (server symbols included), never removes any */
export const appendMissingSymbols = (sprite: SVGElement, icons: IconDefinition[]) => {
  const present = new Set(Array.from(sprite.children, symbol => symbol.id))
  const missing = icons.filter(icon => !present.has(getSymbolId(icon)))

  if (missing.length) sprite.insertAdjacentHTML('beforeend', getSymbolsHtml(missing))
}
