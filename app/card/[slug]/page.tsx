import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  buildTwitterIntent,
  buildTelegramShare,
  defaultShareCopy,
  type CardTier,
} from "@/lib/share-intents"

/**
 * Public share-card landing page.
 *
 * Purpose:
 *   1. Provide a URL that unfurls on X / Telegram / Discord with the card as
 *      the OG image.
 *   2. Give clickers a "Generated on Vezta" landing with a referral CTA.
 *
 * The OG image itself is served by the backend at
 *   `${BACKEND_URL}/api/v1/share-card/public/{slug}`
 * so scrapers pull the PNG directly from the backend CDN — no Next.js
 * rendering involved.
 */

type ShareCardMetadata = {
  slug: string
  title: string
  description: string
  imageUrl: string
  width: number
  height: number
  tier: CardTier | null
  type: string
  subjectLabel: string | null
  timeframe: string | null
  referralCode: string | null
  createdAt: string
}

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ??
  process.env.BACKEND_URL ??
  "https://backend.vezta.io"

const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://vezta.io"

async function fetchMeta(slug: string): Promise<ShareCardMetadata | null> {
  try {
    const res = await fetch(
      `${BACKEND_URL}/api/v1/share-card/public/${encodeURIComponent(slug)}/meta`,
      {
        // Re-fetch occasionally so a newly-completed card shows fresh copy,
        // but cache aggressively because the image rarely changes once built.
        next: { revalidate: 300 },
      },
    )
    if (!res.ok) return null
    return (await res.json()) as ShareCardMetadata
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const meta = await fetchMeta(slug)

  if (!meta) {
    return {
      title: "Share card not found · Vezta",
      description: "This Vezta share card link has expired or is invalid.",
      robots: { index: false, follow: false },
    }
  }

  return {
    title: meta.title,
    description: meta.description,
    robots: { index: false, follow: false },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `${PUBLIC_SITE_URL}/card/${meta.slug}`,
      siteName: "Vezta",
      type: "website",
      images: [
        {
          url: meta.imageUrl,
          width: meta.width,
          height: meta.height,
          alt: meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [meta.imageUrl],
      site: "@vezta_io",
    },
  }
}

export default async function ShareCardPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const meta = await fetchMeta(slug)
  if (!meta) notFound()

  const referralSuffix = meta.referralCode
    ? `?ref=${encodeURIComponent(meta.referralCode)}`
    : ""
  const ctaHref = `${PUBLIC_SITE_URL}/${referralSuffix}`
  const publicUrl = `${PUBLIC_SITE_URL}/card/${meta.slug}`

  const shareText = defaultShareCopy({ tier: meta.tier })
  const twitterHref = buildTwitterIntent({
    text: shareText,
    url: publicUrl,
    hashtags: ["PredictionMarkets", "Vezta"],
  })
  const telegramHref = buildTelegramShare({ text: shareText, url: publicUrl })

  return (
    <main className="min-h-screen bg-black text-white antialiased">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-8 px-6 py-10 sm:py-16">
        <header className="flex w-full items-center justify-between">
          <a href={PUBLIC_SITE_URL} className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">Vezta</span>
          </a>
          <span className="font-mono text-xs text-white/50">
            {meta.type.toLowerCase()}
            {meta.timeframe ? ` · ${meta.timeframe}` : ""}
          </span>
        </header>

        <section className="w-full">
          {/* Using a plain <img> tag because the image is served cross-origin
              from the backend; Next's <Image> would require a remotePatterns
              entry per-environment and adds no benefit for a single hero. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meta.imageUrl}
            alt={meta.title}
            width={meta.width}
            height={meta.height}
            className="h-auto w-full rounded-none border border-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.05)]"
          />
        </section>

        <section className="flex w-full flex-col items-center gap-3 text-center">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {meta.title}
          </h1>
          <p className="max-w-[620px] text-sm text-white/60 sm:text-base">
            Generated on Vezta — the prediction-market trading terminal.
          </p>
        </section>

        <section className="flex flex-col items-center gap-3">
          <a
            href={ctaHref}
            className="inline-flex items-center justify-center px-6 py-3 font-semibold text-black"
            style={{ backgroundColor: "#D4FF2B" }}
          >
            Start trading prediction markets
          </a>

          <div className="flex items-center gap-3 text-sm">
            <a
              href={twitterHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              Share on X
            </a>
            <span className="text-white/30">·</span>
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              Share on Telegram
            </a>
          </div>
        </section>

        <footer className="pt-8 text-center font-mono text-xs text-white/40">
          {meta.slug} · {new Date(meta.createdAt).toISOString().slice(0, 10)}
        </footer>
      </div>
    </main>
  )
}
