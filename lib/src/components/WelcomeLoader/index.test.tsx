import { screen } from '@testing-library/react'

import { render } from '@tests'

import { WelcomeLoader } from './index'

const useLottie = vi.fn<(options: { loop: boolean }) => { View: JSX.Element }>(() => ({
  View: <svg />,
}))

// lottie needs a real canvas, which jsdom does not provide
vi.mock('lottie-light-react', () => ({
  useLottie: (options: { loop: boolean }) => useLottie(options),
}))

const mockReducedMotion = (matches: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches })
}

describe('<WelcomeLoader>', () => {
  afterEach(() => {
    useLottie.mockClear()
  })

  it('should be announced as a loading status', () => {
    render(<WelcomeLoader />)

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })

  it('should hide the animation from assistive technologies', () => {
    const { container } = render(<WelcomeLoader />)

    const svg = container.querySelector('svg')

    expect(svg).toBeInTheDocument()
    expect(svg?.closest('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('should accept a custom label', () => {
    render(<WelcomeLoader aria-label="Chargement" />)

    expect(screen.getByRole('status', { name: 'Chargement' })).toBeInTheDocument()
  })

  it('should loop by default', () => {
    mockReducedMotion(false)
    render(<WelcomeLoader />)

    expect(useLottie).toHaveBeenCalledWith(expect.objectContaining({ loop: true }))
  })

  it('should play once when reduced motion is requested', () => {
    mockReducedMotion(true)
    render(<WelcomeLoader />)

    expect(useLottie).toHaveBeenCalledWith(expect.objectContaining({ loop: false }))
  })
})
