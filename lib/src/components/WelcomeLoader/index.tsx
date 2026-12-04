import { useLottie } from 'lottie-light-react'
import { forwardRef, useEffect, useState } from 'react'

import { classNames } from '@/utils'

import loader from './loader.json'
import styles from './welcome-loader.module.scss'

const cx = classNames(styles)

const getReducedMotionQuery = () =>
  typeof window !== 'undefined'
    ? window.matchMedia?.('(prefers-reduced-motion: reduce)')
    : undefined

const usePrefersReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => getReducedMotionQuery()?.matches === true
  )

  useEffect(() => {
    const query = getReducedMotionQuery()
    if (!query?.addEventListener) return

    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches)
    query.addEventListener('change', onChange)

    return () => query.removeEventListener('change', onChange)
  }, [])

  return prefersReducedMotion
}

export const WelcomeLoader = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const prefersReducedMotion = usePrefersReducedMotion()
    const options = {
      animationData: loader,
      // play once instead of looping when the user asks to reduce motion;
      // useLottie reloads the animation when loop changes
      loop: !prefersReducedMotion,
    }

    const { View } = useLottie(options)

    return (
      <div className={cx('root', className)} ref={ref} {...props}>
        {View}
      </div>
    )
  }
)

WelcomeLoader.displayName = 'WelcomeLoader'
