import { useEffect, useRef, useState } from 'react'

import { BellIcon, HeartIcon, PlusIcon } from '@/components/IconNext/icons'

type Stats = {
  inlineBytes: number
  instances: number
  legacyPageSymbols: number
  pageSymbols: number
  registryBytes: number
  registrySymbols: number
}

// Weight of the icon drawing (the <path d="..."> markup) found in a <symbol>
const getSymbolBytes = (href: string) =>
  document.getElementById(href.slice(1))?.innerHTML.length ?? 0

const countStats = (container: HTMLElement | null): Stats => {
  const hrefs = Array.from(container?.querySelectorAll('use[href^="#wui-icon-"]') ?? []).map(
    use => use.getAttribute('href') as string
  )
  const distinctHrefs = Array.from(new Set(hrefs))

  return {
    // what a plain <svg><path/></svg> per instance would cost: the drawing is repeated each time
    inlineBytes: hrefs.reduce((total, href) => total + getSymbolBytes(href), 0),
    instances: hrefs.length,
    legacyPageSymbols: document.querySelectorAll('symbol:not([id^="wui-icon-"])').length,
    // shared by every example of the page
    pageSymbols: document.querySelectorAll('[data-wui-icon-symbols] symbol').length,
    // what IconNext really costs: the drawing is written once per distinct icon
    registryBytes: distinctHrefs.reduce((total, href) => total + getSymbolBytes(href), 0),
    registrySymbols: distinctHrefs.length,
  }
}

const Row = ({ label, value }: { label: string; value?: number | string }) => (
  <>
    <dt>{label}</dt>
    <dd className="font-bold">{value ?? '…'}</dd>
  </>
)

// 9 icons are displayed below: 3 different icons, each one rendered 3 times.
const Example = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [stats, setStats] = useState<Stats>()

  useEffect(() => {
    const id = setInterval(() => setStats(countStats(containerRef.current)), 500)
    return () => clearInterval(id)
  }, [])

  const savedPercent =
    stats && stats.inlineBytes > 0
      ? Math.round((1 - stats.registryBytes / stats.inlineBytes) * 100)
      : undefined

  return (
    <div className="flex flex-col gap-lg">
      <div ref={containerRef}>
        {[PlusIcon, HeartIcon, BellIcon].flatMap((IconComponent, index) =>
          [1, 2, 3].map(count => <IconComponent key={`${index}-${count}`} />)
        )}
      </div>

      <div>
        <b>The 9 icons above</b>
        <p>
          The drawing of an icon (its <code>{'<path d="…">'}</code>) is the heavy part. With
          IconNext it is written once per distinct icon, in a shared <code>{'<symbol>'}</code>. Each
          instance is only a short <code>{'<use>'}</code> that points to it.
        </p>
        <dl className="grid grid-cols-[auto_auto] gap-x-xl justify-start">
          <Row label="Icons displayed (instances)" value={stats?.instances} />
          <Row label="Different icons" value={stats?.registrySymbols} />
          <Row
            label="Drawing markup in the DOM with IconNext"
            value={stats ? `${stats.registryBytes} characters` : null}
          />
          <Row
            label="Drawing markup if each instance had its own inline svg"
            value={stats ? `${stats.inlineBytes} characters` : null}
          />
          <Row label="Saved" value={savedPercent !== undefined ? `${savedPercent}%` : undefined} />
        </dl>
      </div>

      <div>
        <b>The whole page</b>
        <p>
          Every example of this page shares the same registry, so the numbers below include the
          icons displayed by the other examples.
        </p>
        <dl className="grid grid-cols-[auto_auto] gap-x-xl justify-start">
          <Row label="Symbols written by IconNextProvider" value={stats?.pageSymbols} />
          <Row label="Symbols in the legacy <Sprite />" value={stats?.legacyPageSymbols} />
        </dl>
      </div>
    </div>
  )
}

export default Example
