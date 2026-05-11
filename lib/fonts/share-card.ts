import localFont from 'next/font/local'

export const shareCardFont = localFont({
  src: [
    { path: '../../public/fonts/Inter-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/Inter-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-share-card',
  display: 'swap',
  preload: false,
})
