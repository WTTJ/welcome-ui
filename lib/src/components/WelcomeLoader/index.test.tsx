import { screen } from '@testing-library/react'
import { act } from 'react'

import { render } from '@tests'

import { WelcomeLoader } from './index'

type LottieOptions = { autoplay: boolean; initialSegment?: [number, number]; loop: boolean }

const useLottie = vi.fn<(options: LottieOptions) => { View: JSX.Element }>(() => ({
  View: <svg />,
}))

// lottie needs a real canvas, which jsdom does not provide
vi.mock('lottie-light-react', () => ({
  useLottie: (options: LottieOptions) => useLottie(options),
}))

const ANIMATED = expect.objectContaining({ autoplay: true, initialSegment: undefined, loop: true })
const STILL = expect.objectContaining({
  autoplay: false,
  initialSegment: expect.any(Array),
  loop: false,
})

type Listener = (event: { matches: boolean }) => void

const mockReducedMotion = (matches: boolean) => {
  let listener: Listener | undefined
  const query = {
    addEventListener: vi.fn((_: string, cb: Listener) => {
      listener = cb
    }),
    matches,
    removeEventListener: vi.fn(),
  }
  window.matchMedia = vi.fn().mockReturnValue(query)

  return {
    change: (next: boolean) => act(() => listener?.({ matches: next })),
    query,
  }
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

  it('should animate in a loop by default', () => {
    mockReducedMotion(false)
    render(<WelcomeLoader />)

    expect(useLottie).toHaveBeenCalledWith(ANIMATED)
  })

  it('should show a still logo when reduced motion is requested', () => {
    mockReducedMotion(true)
    render(<WelcomeLoader />)

    expect(useLottie).toHaveBeenCalledWith(STILL)
  })

  it('should stop animating when reduced motion is enabled while mounted', () => {
    const { change, query } = mockReducedMotion(false)
    const { unmount } = render(<WelcomeLoader />)
    expect(useLottie).toHaveBeenLastCalledWith(ANIMATED)

    change(true)
    expect(useLottie).toHaveBeenLastCalledWith(STILL)

    unmount()
    expect(query.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })

  it('should stop animating when reduced motion is enabled before subscribing', () => {
    const { query } = mockReducedMotion(false)
    query.addEventListener.mockImplementation(() => {
      query.matches = true
    })
    render(<WelcomeLoader />)

    expect(useLottie).toHaveBeenLastCalledWith(STILL)
  })
})
