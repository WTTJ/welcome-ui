import type { IconDefinition } from './icon-definition'

/**
 * Set of the icons rendered under one <IconNextProvider>.
 *
 * `register` is called while rendering (it only fills a Map), so the symbols are known on the
 * server too. It cannot notify React at that moment (updating a component while rendering another
 * one is forbidden), so listeners are notified later, from a layout effect, by `notifyIfChanged`.
 */
export const createIconStore = () => {
  const icons = new Map<string, IconDefinition>()
  const listeners = new Set<() => void>()
  let hasUnnotifiedIcons = false

  return {
    getIcons: () => Array.from(icons.values()),
    /** tells the listeners about icons registered since the last call. No-op when nothing changed. */
    notifyIfChanged: () => {
      if (!hasUnnotifiedIcons) return
      hasUnnotifiedIcons = false
      listeners.forEach(listener => listener())
    },
    /** idempotent */
    register: (icon: IconDefinition) => {
      if (icons.has(icon.id)) return
      icons.set(icon.id, icon)
      hasUnnotifiedIcons = true
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type IconStore = ReturnType<typeof createIconStore>
