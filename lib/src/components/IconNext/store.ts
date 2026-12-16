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
  let version = 0
  let notifiedVersion = 0
  let snapshot: IconDefinition[] = []
  let snapshotVersion = 0

  return {
    /** stable between two changes, as useSyncExternalStore requires */
    getSnapshot: () => {
      if (snapshotVersion !== version) {
        snapshot = Array.from(icons.values())
        snapshotVersion = version
      }
      return snapshot
    },
    /** tells the listeners about icons registered since the last call. No-op when nothing changed. */
    notifyIfChanged: () => {
      if (notifiedVersion === version) return
      notifiedVersion = version
      listeners.forEach(listener => listener())
    },
    /** idempotent */
    register: (icon: IconDefinition) => {
      if (icons.has(icon.id)) return
      icons.set(icon.id, icon)
      version += 1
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
