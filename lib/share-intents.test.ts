import { describe, it, expect } from 'vitest'
import {
  buildTraderPnlShareUrl,
  buildTwitterIntent,
  buildTelegramShare,
} from './share-intents'

describe('buildTraderPnlShareUrl (item 10)', () => {
  it('builds the bare /share/pnl/{id} URL when no timeframe is provided', () => {
    expect(buildTraderPnlShareUrl('user-123')).toBe(
      'https://vezta.io/share/pnl/user-123',
    )
  })

  it('encodes URL-unsafe characters in the id', () => {
    expect(buildTraderPnlShareUrl('a/b?c')).toBe(
      'https://vezta.io/share/pnl/a%2Fb%3Fc',
    )
  })

  it('appends the timeframe query when supplied', () => {
    expect(buildTraderPnlShareUrl('u', { timeframe: '7D' })).toBe(
      'https://vezta.io/share/pnl/u?timeframe=7D',
    )
  })

  it('strips trailing slash from baseUrl override', () => {
    expect(
      buildTraderPnlShareUrl('u', { baseUrl: 'https://example.com/' }),
    ).toBe('https://example.com/share/pnl/u')
  })

  it('integrates with buildTwitterIntent — encoded URL appears in the tweet', () => {
    const tweetUrl = buildTwitterIntent({
      text: 'Look at my PnL',
      url: buildTraderPnlShareUrl('u1', { timeframe: '30D' }),
    })
    expect(tweetUrl).toContain('twitter.com/intent/tweet')
    expect(tweetUrl).toContain(
      encodeURIComponent('https://vezta.io/share/pnl/u1?timeframe=30D'),
    )
  })

  it('integrates with buildTelegramShare — encoded URL appears in the share', () => {
    const tgUrl = buildTelegramShare({
      text: 'Look at my PnL',
      url: buildTraderPnlShareUrl('u1'),
    })
    expect(tgUrl).toContain('t.me/share/url')
    expect(tgUrl).toContain(encodeURIComponent('https://vezta.io/share/pnl/u1'))
  })
})
