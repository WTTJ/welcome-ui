import { render as renderWithoutProvider, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import { render } from '@tests'

import { HeartIcon, PlusIcon } from './icons'

import { createIcon, IconNextProvider } from './'

describe('IconNext', () => {
  describe('without provider', () => {
    // the shared test renderer mounts the provider, so these use the bare RTL render
    it('renders a self-contained inline svg', () => {
      renderWithoutProvider(<PlusIcon data-testid="icon" />)

      const svg = screen.getByTestId('icon')
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
      expect(svg.querySelector('path')).toBeInTheDocument()
      expect(svg.querySelector('use')).not.toBeInTheDocument()
      expect(document.querySelector('symbol')).not.toBeInTheDocument()
    })
  })

  describe('with provider', () => {
    it('writes one symbol per distinct icon and one <use> per instance', () => {
      render(
        <IconNextProvider>
          <PlusIcon aria-label="add" data-testid="first" />
          <PlusIcon data-testid="second" size="lg" />
          <HeartIcon data-testid="third" />
        </IconNextProvider>
      )

      expect(screen.getByTestId('first').querySelector('use')).toHaveAttribute(
        'href',
        '#wui-icon-plus'
      )
      expect(screen.getByTestId('first')).toHaveAttribute('role', 'img')
      expect(screen.getByTestId('second')).toHaveClass(/size-lg/)
      expect(document.querySelectorAll('#wui-icon-plus')).toHaveLength(1)
      expect(document.querySelectorAll('#wui-icon-heart')).toHaveLength(1)
      expect(document.querySelectorAll('symbol')).toHaveLength(2)
    })

    it('adds the symbol of an icon rendered after the first render', () => {
      const { rerender } = render(
        <IconNextProvider>
          <PlusIcon />
        </IconNextProvider>
      )
      expect(document.querySelectorAll('symbol')).toHaveLength(1)

      rerender(
        <IconNextProvider>
          <PlusIcon />
          <HeartIcon />
        </IconNextProvider>
      )

      expect(document.getElementById('wui-icon-heart')).toBeInTheDocument()
      expect(document.querySelectorAll('symbol')).toHaveLength(2)
    })

    it('renders the symbols on the server, after the content', () => {
      const html = renderToString(
        <IconNextProvider>
          <PlusIcon />
          <PlusIcon />
        </IconNextProvider>
      )

      expect(html).toContain('<use href="#wui-icon-plus"')
      expect(html.match(/<symbol/g)).toHaveLength(1)
      expect(html.indexOf('<symbol')).toBeGreaterThan(html.indexOf('<use'))
    })
  })

  it('applies custom className', () => {
    render(<PlusIcon className="custom-class" data-testid="icon" />)

    expect(screen.getByTestId('icon')).toHaveClass(/custom-class/)
  })

  describe('createIcon (public)', () => {
    const StarIcon = createIcon({
      body: '<path d="M0 0h1v1z"/>',
      id: 'test-star',
      viewBox: '0 0 8 8',
    })

    it('builds an icon that renders inline without provider', () => {
      renderWithoutProvider(<StarIcon data-testid="icon" />)

      expect(screen.getByTestId('icon')).toHaveAttribute('viewBox', '0 0 8 8')
    })

    it('shares the provider with the generated icons', () => {
      render(
        <IconNextProvider>
          <PlusIcon />
          <StarIcon />
        </IconNextProvider>
      )

      expect(document.getElementById('wui-icon-test-star')).toBeInTheDocument()
      expect(document.querySelectorAll('symbol')).toHaveLength(2)
    })

    // props are excluded from the type, cast to simulate untyped callers
    const foreignProps = {
      children: <circle data-testid="foreign" />,
      dangerouslySetInnerHTML: { __html: '<rect data-testid="foreign-html"/>' },
    } as unknown as Record<string, never>

    it('ignores children and dangerouslySetInnerHTML inline, keeps generated body', () => {
      renderWithoutProvider(<StarIcon data-testid="icon" {...foreignProps} />)

      const svg = screen.getByTestId('icon')

      expect(svg.innerHTML).toBe('<path d="M0 0h1v1z"></path>')
    })

    it('ignores children and dangerouslySetInnerHTML with provider, keeps <use> reference', () => {
      render(
        <IconNextProvider>
          <StarIcon data-testid="icon" {...foreignProps} />
        </IconNextProvider>
      )

      const svg = screen.getByTestId('icon')

      expect(svg.children).toHaveLength(1)
      expect(svg.querySelector('use')).toHaveAttribute('href', '#wui-icon-test-star')
    })
  })
})
