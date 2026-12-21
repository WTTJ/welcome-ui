import type { ForwardRefExoticComponent, RefAttributes } from 'react'

import type { ForwardRefProps } from '@/utils'

/** type of every generated icon component (`<InfoCircleIcon />`), useful for maps of icons */
export type IconNextComponent = ForwardRefExoticComponent<
  IconNextProps & RefAttributes<SVGSVGElement>
>

export interface IconNextOptions {
  size?: '2xl' | '3xl' | 'lg' | 'md' | 'sm' | 'xl' | 'xs' | 'xxl'
}

/**
 * `children` and `dangerouslySetInnerHTML` are excluded: the svg content is generated from the
 * icon definition (inline body or provider `<use>` reference) and must not be overridden.
 */
export type IconNextProps = Omit<
  ForwardRefProps<IconNextOptions, 'svg'>,
  'children' | 'dangerouslySetInnerHTML'
>
