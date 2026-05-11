import { describe, it, expect } from 'vitest'
import { deriveKalshiImageUrl, resolveMarketImageUrl } from '@/lib/market-image'

const CDN = 'https://kalshi-public-docs.s3.amazonaws.com/series-images-webp'

describe('deriveKalshiImageUrl', () => {
  it('extracts the series prefix from an uppercase ticker slug', () => {
    expect(deriveKalshiImageUrl('KXSB-26-PHI')).toBe(`${CDN}/KXSB.webp`)
  })

  it('handles lowercase slugs (DFlow normalizer lowercases tickers)', () => {
    expect(deriveKalshiImageUrl('kxncaaf-26-uga')).toBe(`${CDN}/KXNCAAF.webp`)
  })

  it('handles compound series prefixes', () => {
    expect(deriveKalshiImageUrl('KXNBAGAME-26MAR01SASNYK-SAS')).toBe(`${CDN}/KXNBAGAME.webp`)
  })

  it('returns empty string when slug has no series prefix', () => {
    expect(deriveKalshiImageUrl('1234-abc')).toBe('')
  })

  it('returns empty string for null or undefined', () => {
    expect(deriveKalshiImageUrl(null)).toBe('')
    expect(deriveKalshiImageUrl(undefined)).toBe('')
    expect(deriveKalshiImageUrl('')).toBe('')
  })
})

describe('resolveMarketImageUrl', () => {
  it('returns the existing imageUrl when present', () => {
    expect(resolveMarketImageUrl({
      imageUrl: 'https://example.com/img.png',
      source: 'kalshi',
      slug: 'KXSB-26-PHI',
    })).toBe('https://example.com/img.png')
  })

  it('derives kalshi CDN URL when imageUrl is empty', () => {
    expect(resolveMarketImageUrl({
      imageUrl: '',
      source: 'kalshi',
      slug: 'KXSB-26-PHI',
    })).toBe(`${CDN}/KXSB.webp`)
  })

  it('returns empty string for non-kalshi sources without imageUrl', () => {
    expect(resolveMarketImageUrl({
      imageUrl: null,
      source: 'polymarket',
      slug: 'will-trump-win-2028',
    })).toBe('')
  })
})
