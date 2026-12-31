import type { ReactNode } from 'react'
import { createContext, useState } from 'react'

import { SpriteNext } from './sprite-next'
import type { IconStore } from './store'
import { createIconStore } from './store'

/** undefined outside of <IconNextProvider>: icons then render their own inline <svg> */
export const IconNextContext = createContext<IconStore | undefined>(undefined)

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
