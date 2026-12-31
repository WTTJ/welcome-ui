import type { Metadata } from 'next'

import { IconNextProvider } from '@/components/IconNext'

import { Footer } from '~/build-app/components/Footer'
import { Header } from '~/build-app/components/Header'
import { Toast } from '~/build-app/components/Toast'
import { getPages } from '~/build-app/utils/pages-components'
import { getPages as getPagesExport } from '~/build-app/utils/pages-exports'

import './global.css'

export const metadata: Metadata = {
  description:
    'Here you’ll find all the core components you need to create a delightful webapp. Customizable design system from Welcome to the jungle with react, typescript, tailwindcss, ariakit and a lot of love 💛',
  openGraph: {
    images: 'https://www.welcome-ui.com/og-image.png',
  },
  title: 'Welcome UI - Customizable design system with react',
}

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  const pagesComponents = getPages()
  const pagesFoundations = getPagesExport('foundations')

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link href="/favicon.png" rel="icon" type="image/png" />
      </head>
      <body>
        <IconNextProvider>
          <div className="max-w-1400 mx-auto px-md">
            <Header components={pagesComponents} foundations={pagesFoundations} />
            <Toast />
            {children}
            <Footer />
          </div>
        </IconNextProvider>
      </body>
    </html>
  )
}

export default RootLayout
