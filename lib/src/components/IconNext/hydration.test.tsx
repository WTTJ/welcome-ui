import { act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { lazy, Suspense } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { HeartIcon, PlusIcon } from './icons'

import { IconNextProvider } from './'

const tree = (boundaryContent: ReactNode) => (
  <IconNextProvider>
    <PlusIcon />
    <Suspense fallback={null}>{boundaryContent}</Suspense>
  </IconNextProvider>
)

/** server HTML of `serverTree` in the page, then hydrated with `clientTree`; collects React errors */
const hydratePage = async (serverTree: ReactNode, clientTree: ReactNode) => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  container.innerHTML = renderToString(serverTree)

  const errors: unknown[] = []
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    errors.push(args)
  })

  let root!: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, clientTree, { onRecoverableError: error => errors.push(error) })
  })

  return {
    container,
    errors,
    render: (element: ReactNode) => act(async () => root.render(element)),
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

const symbolIds = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('symbol'), symbol => symbol.id)

describe('IconNext hydration with a deferred Suspense boundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the server symbols while the boundary is dehydrated, without hydration error', async () => {
    let resolveBoundary: (module: { default: () => ReactNode }) => void = () => {}
    const Deferred = lazy(
      () =>
        new Promise<{ default: () => ReactNode }>(resolve => {
          resolveBoundary = resolve
        })
    )

    const page = await hydratePage(tree(<HeartIcon />), tree(<Deferred />))

    // the boundary has not registered the heart icon yet, its server symbol must stay
    expect(page.errors).toEqual([])
    expect(symbolIds(page.container)).toEqual(['wui-icon-plus', 'wui-icon-heart'])

    await act(async () => {
      resolveBoundary({ default: () => <HeartIcon /> })
    })

    expect(page.errors).toEqual([])
    expect(symbolIds(page.container)).toEqual(['wui-icon-plus', 'wui-icon-heart'])

    await page.unmount()
  })

  it('appends the symbol of an icon that only the client renders', async () => {
    const page = await hydratePage(tree(null), tree(null))

    expect(symbolIds(page.container)).toEqual(['wui-icon-plus'])

    await page.render(tree(<HeartIcon />))

    expect(symbolIds(page.container)).toEqual(['wui-icon-plus', 'wui-icon-heart'])

    await page.unmount()
  })
})
