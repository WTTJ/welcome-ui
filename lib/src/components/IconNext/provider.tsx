import type { CSSProperties, ReactNode } from 'react'
import { createContext, useState, useSyncExternalStore } from 'react'

import type { IconDefinition } from './icon-definition'
import type { IconStore } from './store'
import { createIconStore } from './store'

/** prefix avoids clashes with the legacy sprite ids and with other welcome-ui copies */
export const getSymbolId = (icon: Pick<IconDefinition, 'id'>) => `wui-icon-${icon.id}`

/** undefined outside of <IconNextProvider>: icons then render their own inline <svg> */
export const IconNextContext = createContext<IconStore | undefined>(undefined)

// not display:none, some browsers do not resolve gradients/masks inside a hidden <svg>
const hiddenStyle: CSSProperties = { height: 0, overflow: 'hidden', position: 'absolute', width: 0 }

const SpriteNext = ({ store }: { store: IconStore }) => {
  const icons = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)

  return (
    <svg aria-hidden="true" data-wui-icon-symbols="" focusable="false" style={hiddenStyle}>
      {icons.map(icon => (
        <symbol
          dangerouslySetInnerHTML={{ __html: icon.body }}
          id={getSymbolId(icon)}
          key={icon.id}
          viewBox={icon.viewBox}
        />
      ))}
    </svg>
  )
}

/**
 * Collects the icons rendered below it and writes ONE <symbol> per distinct icon in a hidden <svg>.
 * Every icon instance is then only a small <use>. Works on the server (the symbols block is
 * rendered after the children, so it is complete when it renders).
 * Optional: without it each icon renders its own inline <svg>.
 */
export const IconNextProvider = ({ children }: { children?: ReactNode }) => {
  const [store] = useState(createIconStore)

  return (
    <IconNextContext.Provider value={store}>
      {children}
      <SpriteNext store={store} />
    </IconNextContext.Provider>
  )
}
