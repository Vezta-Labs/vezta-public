import type { Metadata } from "next"
import { Space_Grotesk, JetBrains_Mono } from "next/font/google"
import NextTopLoader from "nextjs-toploader"
import { GoogleAnalytics } from "@next/third-parties/google"
import { ThemeProvider } from "@/providers/theme-provider"
import { GoogleAuthProvider } from "@/providers/google-auth-provider"
import { QueryProvider } from "@/providers/query-provider"
import { AuthProvider } from "@/providers/auth-provider"
import { WalletProvider } from "@/providers/wallet-provider"
import { WsProvider } from "@/lib/ws/provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DynamicToaster } from "@/components/layout/dynamic-toaster"
import { MockProvider } from "@/src/mocks/mock-provider"
import "./globals.css"

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Vezta",
  description: "Prediction market trading terminal",
  icons: {
    icon: "/logo/1.svg",
    apple: "/logo/1.svg",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark overscroll-none" suppressHydrationWarning>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
      <body className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased overscroll-none`}>
        <NextTopLoader
          color="#D4FF2B"
          height={1.5}
          showSpinner={false}
          shadow="0 0 12px #D4FF2B66,0 0 6px #D4FF2B33"
          zIndex={99999}
        />
        <ThemeProvider>
          <MockProvider>
            <GoogleAuthProvider>
              <QueryProvider>
                <AuthProvider>
                  <WalletProvider>
                    <WsProvider>
                      <TooltipProvider>
                        {children}
                        <DynamicToaster />
                      </TooltipProvider>
                    </WsProvider>
                  </WalletProvider>
                </AuthProvider>
              </QueryProvider>
            </GoogleAuthProvider>
          </MockProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
