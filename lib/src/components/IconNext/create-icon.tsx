import { forwardRef, useContext } from 'react'

import { classNames } from '@/utils/classNames'
import { useIsomorphicLayoutEffect } from '@/utils/use-isomorphic-layout-effect'

import type { IconDefinition } from './icon-definition'
import iconStyles from './icon-next.module.scss'
import { getSymbolId, IconNextContext } from './provider'
import type { IconNextComponent, IconNextProps } from './types'

const cx = classNames(iconStyles)

/**
 * Factory used by the generated icon modules (`icons/*.ts`). Public so that design-system
 * extension libraries can build their own icons in the same provider context.
 */
export const createIcon = (definition: IconDefinition): IconNextComponent => {
  const IconComponent = forwardRef<SVGSVGElement, IconNextProps>(
    (
      {
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledby,
        className,
        size = 'md',
        ...rest
      },
      ref
    ) => {
      const store = useContext(IconNextContext)

      // fills the store while rendering, so the server output knows this icon
      store?.register(definition)
      // tells the provider about icons that appear after its first render (modal, lazy route…)
      useIsomorphicLayoutEffect(() => store?.notifyIfChanged(), [store])

      const hasLabel = ariaLabel || ariaLabelledby

      const props = {
        'aria-hidden': hasLabel ? ('false' as const) : ('true' as const),
        'aria-label': ariaLabel,
        className: cx('root', `size-${size}`, `name-${definition.id}`, className),
        ref,
        role: hasLabel ? ('img' as const) : undefined,
        ...rest,
      }

      // no provider: self-contained inline svg (SSR safe, ErrorBoundary safe)
      if (!store) {
        return (
          <svg
            {...props}
            dangerouslySetInnerHTML={{ __html: definition.body }}
            viewBox={definition.viewBox}
          />
        )
      }

      return (
        <svg {...props}>
          <use href={`#${getSymbolId(definition)}`} />
        </svg>
      )
    }
  )

  IconComponent.displayName = `Icon(${definition.id})`

  return IconComponent
}
