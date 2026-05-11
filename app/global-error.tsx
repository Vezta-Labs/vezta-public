"use client"

import { useEffect } from "react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[GlobalError]", error)
  }, [error])

  return (
    <html lang="en" className="dark">
      <body className="bg-black text-white font-sans antialiased">
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="max-w-md text-center space-y-4">
            <div className="text-4xl font-bold text-red-500">Something went wrong</div>
            <p className="text-sm text-neutral-400">
              An unexpected error occurred. Please try again.
            </p>
            <button
              onClick={reset}
              className="rounded-sm bg-white/10 px-6 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
