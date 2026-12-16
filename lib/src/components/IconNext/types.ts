import type { ForwardRefExoticComponent, RefAttributes } from 'react'

import type { ForwardRefProps } from '@/utils'

/** type of every generated icon component (`<InfoCircleIcon />`), useful for maps of icons */
export type IconNextComponent = ForwardRefExoticComponent<
  IconNextProps & RefAttributes<SVGSVGElement>
>

export interface IconNextOptions {
  size?: '2xl' | '3xl' | 'lg' | 'md' | 'sm' | 'xl' | 'xs' | 'xxl'
}

export type IconNextProps = ForwardRefProps<IconNextOptions, 'svg'>
