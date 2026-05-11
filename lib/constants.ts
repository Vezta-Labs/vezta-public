export const CATEGORIES = ['All Markets', 'Trump', 'Politics', 'Culture', 'World', 'Sports', 'Crypto', 'Finance', 'Economy', 'Tech', 'Breaking News', 'Geopolitics', 'New'] as const
export const VOLUME_FILTERS = ['All', '>$1K', '>$10K', '>$100K', '>$1M'] as const
export const PROBABILITY_FILTERS = ['All', '40%-60%', '>80%', '>95%', '>99%'] as const
export const LIQUIDITY_FILTERS = ['All', '>$1K', '>$10K', '>$100K', '>$1M'] as const
export const END_DATE_FILTERS = ['All', '<1W', '<1M', '<3M', '<1Y'] as const
export const PROVIDER_FILTERS = ['All', 'Polymarket', 'Kalshi'] as const
export const MARKET_AGE_FILTERS = ['All', '<1D', '<1W', '<1M', '>1M'] as const
export const STATUS_FILTERS = ['All', 'Active', 'Closing Soon', 'Resolved'] as const
export const SPREAD_FILTERS = ['All', '<5%', '<10%', '<20%'] as const
export const CHANGE_24H_FILTERS = ['All', 'Gainers', 'Losers', '>5%', '>10%'] as const
export const OPEN_INTEREST_FILTERS = ['All', '>$1K', '>$10K', '>$100K', '>$1M'] as const
export const SORT_OPTIONS = ['Hot', 'Volume 24h', 'Total Volume', 'Liquidity', 'Newest', 'Ending Soon', 'Price'] as const

/** Compact sort options exposed in the toolbar dropdown next to the filters. */
export const QUICK_SORT_OPTIONS = ['Hot', 'Volume', 'Closing soon', 'New'] as const

/**
 * Mapping between the URL `?sort=` slug and the canonical `sortOption` string used by
 * `MarketTable`. Keep keys lower-case, no spaces — they show up in the address bar.
 */
export const SORT_PARAM_TO_OPTION: Record<string, string> = {
  hot: 'Hot',
  volume: 'Volume 24h',
  closing: 'Ending Soon',
  new: 'Newest',
  price: 'Price',
  liquidity: 'Liquidity',
  total: 'Total Volume',
}

export const SORT_OPTION_TO_PARAM: Record<string, string> = {
  Hot: 'hot',
  'Volume 24h': 'volume',
  'Ending Soon': 'closing',
  Newest: 'new',
  Price: 'price',
  Liquidity: 'liquidity',
  'Total Volume': 'total',
}
export const TIMEFRAMES = ['1m', '3m', '5m', '15m', '30m', '1H', '4H', '6H', '12H', '24H', '1D'] as const

export const TIMEFRAME_GROUPS = [
  { label: 'Minutes', items: ['1m', '3m', '5m', '15m', '30m'] as const },
  { label: 'Hours', items: ['1H', '4H', '6H', '12H', '24H'] as const },
  { label: 'Days', items: ['1D'] as const },
] as const
export const TRADE_SIZES = [10, 25, 50, 100] as const

export const NAV_ITEMS = [
  { label: 'Terminal', href: '/terminal' },
  { label: 'Monitor', href: '/monitor' },
  { label: 'Discover', href: '/discover' },
  { label: 'Copy', href: '/copy' },
  { label: 'Trackers', href: '/trackers' },
  { label: 'Top Traders', href: '/top-traders' },
  { label: 'AI Signals', href: '/ai-signals' },
  { label: 'Analytics', href: '/analytics' },
  { label: 'Rewards', href: '/rewards' },
  { label: 'Portfolio', href: '/portfolio' },
] as const
