import type { ComponentProps, ComponentPropsWithoutRef } from 'react'

import { render } from '@tests'

import { forwardRefWithAs } from './forwardRefWithAs'

interface BoxOptions {
  variant?: 'primary' | 'secondary'
}

const Box = forwardRefWithAs<BoxOptions, 'div'>(({ as, variant = 'primary', ...rest }, ref) => {
  const Element = as || 'div'

  return <Element data-variant={variant} ref={ref} {...rest} />
})

type BoxProps = ComponentPropsWithoutRef<typeof Box>

describe('forwardRefWithAs', () => {
  describe('ComponentProps<typeof Component>', () => {
    it('should expose the options and the native props of the default element', () => {
      const props: BoxProps = {
        'data-testid': 'box',
        id: 'box',
        title: 'Box',
        variant: 'secondary',
      }

      const { getByTestId } = render(<Box {...props} />)

      expect(getByTestId('box')).toHaveAttribute('data-variant', 'secondary')
      expect(getByTestId('box').tagName).toBe('DIV')
    })

    it('should reject unknown props and invalid option values', () => {
      // @ts-expect-error unknown prop
      const unknownProp: BoxProps = { notAProp: true }
      // @ts-expect-error invalid variant
      const invalidVariant: BoxProps = { variant: 'tertiary' }

      expect(unknownProp).toBeDefined()
      expect(invalidVariant).toBeDefined()
    })

    it('should let a wrapper forward every prop to the component', () => {
      const Wrapper = (props: ComponentProps<typeof Box>) => <Box {...props} />

      const { getByTestId } = render(<Wrapper data-testid="wrapper" variant="secondary" />)

      expect(getByTestId('wrapper')).toHaveAttribute('data-variant', 'secondary')
    })
  })

  describe('as', () => {
    it('should render the element passed to as, with its own props', () => {
      const { getByTestId } = render(<Box as="a" data-testid="link" href="/somewhere" />)

      expect(getByTestId('link').tagName).toBe('A')
      expect(getByTestId('link')).toHaveAttribute('href', '/somewhere')
    })

    it('should reject props of another element without as', () => {
      // @ts-expect-error href is not a div prop
      const element = <Box href="/somewhere" />

      expect(element).toBeDefined()
    })
  })
})
