import type { CSSProperties } from 'react'
import { useRef, useState } from 'react'

import { useIsomorphicLayoutEffect } from '@/utils/use-isomorphic-layout-effect'

import type { IconStore } from './store'
import { appendMissingSymbols, getSymbolsHtml } from './symbols'

// not display:none, some browsers do not resolve gradients/masks inside a hidden <svg>
const hiddenStyle: CSSProperties = { height: 0, overflow: 'hidden', position: 'absolute', width: 0 }

/** Completes the sprite with the icons registered after its first render. Append only. */
const useSyncSymbols = (store: IconStore) => {
  const ref = useRef<SVGSVGElement>(null)

  useIsomorphicLayoutEffect(() => {
    const sprite = ref.current
    if (!sprite) return

    const syncSymbols = () => appendMissingSymbols(sprite, store.getIcons())

    syncSymbols()

    return store.subscribe(syncSymbols)
  }, [store])

  return ref
}

/**
 * Hidden <svg> holding one <symbol> per icon of the store.
 *
 * React does not reconcile the symbols, because a Suspense boundary can still be dehydrated when
 * the sprite hydrates: its icons are not registered yet, but the server HTML already holds their
 * symbols. A store-driven render would mismatch and remove them. Instead:
 * 1. first render: html string of the icons known at that time (all of them on the server)
 * 2. hydration: React keeps the server symbols as they are (`suppressHydrationWarning`)
 * 3. layout effect: icons registered later are appended (boundary hydrated, modal, lazy route…)
 */
export const SpriteNext = ({ store }: { store: IconStore }) => {
  const ref = useSyncSymbols(store)
  // state, not a render value: it must never change, or React would overwrite the appended symbols
  const [firstRenderHtml] = useState(() => getSymbolsHtml(store.getIcons()))

  return (
    <svg
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: firstRenderHtml }}
      data-wui-icon-symbols=""
      focusable="false"
      ref={ref}
      style={hiddenStyle}
      suppressHydrationWarning
    />
  )
}
