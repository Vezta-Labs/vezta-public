import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  reactStrictMode: false,
  outputFileTracingRoot: path.resolve(__dirname),
  // Proxy API requests to the backend so cookies stay same-origin.
  // This avoids cross-origin cookie issues when running localhost → production backend.
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || 'https://backend.vezta.io'
    if (!process.env.BACKEND_URL && process.env.NODE_ENV !== 'production') {
      console.warn('[next.config] BACKEND_URL is not set — API proxy will forward to PRODUCTION (backend.vezta.io). Set BACKEND_URL in .env.local to use a local backend.')
    }
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ]
  },
  async headers() {
    const isDev = process.env.NODE_ENV !== 'production'
    // Allow direct connections to a local backend during `pnpm dev` (Web
    // Share fallback path POSTs blobs / fetches MP4 from the docker stack).
    // Production CSP keeps the strict allowlist.
    const devConnectSrc = isDev
      ? ' http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:*'
      : ''
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://accounts.google.com https://www.googletagmanager.com https://apis.google.com`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https://raw.githubusercontent.com https://polymarket-upload.s3.us-east-2.amazonaws.com https://*.kalshi.com https://kalshi.com https://kalshi-public-docs.s3.amazonaws.com https://kalshi-fallback-images.s3.amazonaws.com https://pbs.twimg.com https://video.twimg.com https://ichef.bbci.co.uk https://i.guim.co.uk https://dims.apnews.com https://image.cnbcfm.com https://static01.nyt.com https://resources.cryptocompare.com https://images.cryptocompare.com https://assets.coingecko.com https://lh3.googleusercontent.com https://*.s3.amazonaws.com https://s3.amazonaws.com https://static.debank.com https://assets.smold.app https://s2.coinmarketcap.com https://static.jup.ag https://icons.llamao.fi https://icons.llama.fi https://*.digitaloceanspaces.com https://*.cdn.digitaloceanspaces.com",
      "connect-src 'self' https://backend.vezta.io wss://backend.vezta.io https://staging.backend.vezta.io wss://staging.backend.vezta.io https://accounts.google.com https://www.googleapis.com https://oauth2.googleapis.com https://lh3.googleusercontent.com https://*.solana.com https://*.helius-rpc.com https://*.g.alchemy.com wss://*.g.alchemy.com wss://ws-subscriptions-clob.polymarket.com https://*.walletconnect.com wss://*.walletconnect.com https://*.walletconnect.org wss://*.walletconnect.org https://*.web3modal.org wss://*.web3modal.org https://api.mainnet-beta.solana.com https://www.google-analytics.com https://li.quest https://*.li.quest https://lifi.gateway.fm" + devConnectSrc,
      "frame-src https://accounts.google.com https://*.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
        ],
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'polymarket-upload.s3.us-east-2.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: '*.kalshi.com',
      },
      {
        protocol: 'https',
        hostname: 'kalshi.com',
      },
      {
        protocol: 'https',
        hostname: 'kalshi-public-docs.s3.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'kalshi-fallback-images.s3.amazonaws.com',
      },
      // Twitter/X profile pics and media
      {
        protocol: 'https',
        hostname: 'pbs.twimg.com',
      },
      {
        protocol: 'https',
        hostname: 'video.twimg.com',
      },
      // News article thumbnails
      {
        protocol: 'https',
        hostname: 'ichef.bbci.co.uk',
      },
      {
        protocol: 'https',
        hostname: 'i.guim.co.uk',
      },
      {
        protocol: 'https',
        hostname: 'dims.apnews.com',
      },
      {
        protocol: 'https',
        hostname: 'image.cnbcfm.com',
      },
      {
        protocol: 'https',
        hostname: 'static01.nyt.com',
      },
      {
        protocol: 'https',
        hostname: 'resources.cryptocompare.com',
      },
      {
        protocol: 'https',
        hostname: 'images.cryptocompare.com',
      },
      // CoinGecko token icons (short-duration market cards)
      {
        protocol: 'https',
        hostname: 'assets.coingecko.com',
      },
      // LI.FI chain icons
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
      },
      // Google profile pictures (Google OAuth avatars)
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      // Additional S3 buckets for news/media images
      {
        protocol: 'https',
        hostname: '*.s3.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 's3.amazonaws.com',
      },
    ],
  },
  turbopack: {
    resolveAlias: {
      jotai: './node_modules/jotai',
      // Route all Kubb-generated API calls through our custom client
      // which adds auth headers, auto-retries on 401, and throws on errors
      '@kubb/plugin-client/clients/fetch': './lib/api/kubb-fetch.ts',
    },
  },
  webpack: (config) => {
    // Force single Jotai instance — pnpm symlinks can cause webpack
    // to resolve multiple copies, triggering the "multiple instances" warning
    config.resolve.alias = {
      ...config.resolve.alias,
      jotai: path.resolve(__dirname, 'node_modules/jotai'),
      // Route all Kubb-generated API calls through our custom client
      '@kubb/plugin-client/clients/fetch': path.resolve(__dirname, 'lib/api/kubb-fetch.ts'),
    }
    return config
  },
}

export default nextConfig
