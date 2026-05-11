import type { Metadata } from "next"

/**
 * Public PnL share landing page.
 *
 * Item 10 in the feedback-fixes pass — auto-attaches the trader PnL card to
 * X (and other unfurlers) via `og:image` and `twitter:image` meta tags.
 *
 * The image itself is rendered synchronously by the backend at
 *   `${BACKEND_URL}/api/v1/og/pnl/{id}`
 * using fresh Prisma data. `id` is interpreted by the backend as either the
 * internal `User.id` UUID or a wallet address — anything else falls back to a
 * generic empty card. No backend metadata round-trip needed; the card is
 * always trader-PnL with `?timeframe=ALL` unless the caller overrides via
 * `?timeframe=` on this page (forwarded to the backend).
 *
 * Compare with `/card/[slug]/page.tsx`: that flow is for the BullMQ-backed
 * publish pipeline keyed by a stable cuid slug (positions, markets, etc).
 * This `/share/pnl/[id]` flow is the synchronous live-data alternative used
 * for trader-PnL cards.
 *
 * Public route, no auth gate. Bots and humans both get the same response.
 */

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ??
  process.env.BACKEND_URL ??
  "https://backend.vezta.io"

const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://vezta.io"

const VALID_TIMEFRAMES = new Set(["1D", "7D", "30D", "ALL"])

function buildOgImageUrl(id: string, timeframe?: string): string {
  const safeId = encodeURIComponent(id)
  const tf = timeframe && VALID_TIMEFRAMES.has(timeframe) ? timeframe : "ALL"
  return `${BACKEND_URL}/api/v1/og/pnl/${safeId}?timeframe=${tf}`
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const { id } = await params
  const sp = await searchParams
  const timeframe = typeof sp.timeframe === "string" ? sp.timeframe : undefined
  const imageUrl = buildOgImageUrl(id, timeframe)
  const pageUrl = `${PUBLIC_SITE_URL}/share/pnl/${encodeURIComponent(id)}`

  const title = "PnL on Vezta"
  const description =
    "Live trader PnL, generated on Vezta — the prediction-market trading terminal."

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: "Vezta",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 675,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
      site: "@vezta_io",
    },
  }
}

export default async function PnlSharePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const sp = await searchParams
  const timeframe = typeof sp.timeframe === "string" ? sp.timeframe : undefined
  const imageUrl = buildOgImageUrl(id, timeframe)

  return (
    <main className="min-h-screen bg-black text-white antialiased">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-8 px-6 py-10 sm:py-16">
        <header className="flex w-full items-center justify-between">
          <a href={PUBLIC_SITE_URL} className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">Vezta</span>
          </a>
          <span className="font-mono text-xs text-white/50">trader pnl</span>
        </header>

        <section className="w-full">
          {/* Plain <img> — image is served cross-origin from the backend; the
              Next.js <Image> component would require a remotePatterns entry
              per environment for no real benefit on a single hero asset. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="PnL on Vezta"
            width={1200}
            height={675}
            className="h-auto w-full rounded-none border border-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.05)]"
          />
        </section>

        <section className="flex w-full flex-col items-center gap-3 text-center">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Trade prediction markets on Vezta
          </h1>
          <p className="max-w-[620px] text-sm text-white/60 sm:text-base">
            Aggregate Polymarket and Kalshi into a single trading terminal.
            Sign up to track top traders, build positions, and share your PnL.
          </p>
        </section>

        <section className="flex flex-col items-center gap-3">
          <a
            href={PUBLIC_SITE_URL}
            className="inline-flex items-center justify-center px-6 py-3 font-semibold text-black"
            style={{ backgroundColor: "#D4FF2B" }}
          >
            Sign up at vezta.io
          </a>
        </section>
      </div>
    </main>
  )
}
