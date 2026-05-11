import type { NewsItem, Comment } from '@/lib/types/news'

export const mockNews: NewsItem[] = [
  { id: 'news-001', title: 'Bitcoin ETF inflows hit $2.4B in single week, highest since launch', source: 'CoinDesk', sourceIcon: '', summary: 'Institutional demand for Bitcoin ETFs continues to surge as weekly inflows reach record levels, pushing BTC toward $140K.', url: '#', publishedAt: '2026-03-07T09:30:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-002', 'mkt-032'] },
  { id: 'news-002', title: 'Trump hints at 2028 run during CPAC speech, crowd erupts', source: 'Politico', sourceIcon: '', summary: 'Former President Trump strongly hinted at running in 2028, telling supporters "we\'re not done yet" at the annual CPAC conference.', url: '#', publishedAt: '2026-03-07T08:15:00Z', sentiment: 'neutral', relatedMarketIds: ['mkt-001', 'mkt-011'] },
  { id: 'news-003', title: 'SEC Commissioner signals openness to staking ETF products', source: 'Bloomberg', sourceIcon: '', summary: 'SEC Commissioner Hester Peirce says the agency should consider approving ETFs that include staking rewards, citing innovation needs.', url: '#', publishedAt: '2026-03-07T07:45:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-005'] },
  { id: 'news-004', title: 'SpaceX Starship completes 3rd successful orbital test', source: 'Reuters', sourceIcon: '', summary: 'SpaceX\'s Starship completed its third successful orbital test flight, with the booster and ship both recovered successfully.', url: '#', publishedAt: '2026-03-06T22:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-003'] },
  { id: 'news-005', title: 'Fed minutes reveal growing consensus for March rate cut', source: 'CNBC', sourceIcon: '', summary: 'Minutes from the latest FOMC meeting show a majority of members favor a 25bp rate cut at the upcoming March meeting.', url: '#', publishedAt: '2026-03-06T20:30:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-006', 'mkt-024'] },
  { id: 'news-006', title: 'GTA 6 launch delayed to Q4 2026, Take-Two confirms', source: 'IGN', sourceIcon: '', summary: 'Take-Two Interactive confirmed GTA 6 will now launch in Q4 2026 instead of the originally planned spring window.', url: '#', publishedAt: '2026-03-06T18:00:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-018'] },
  { id: 'news-007', title: 'Ukraine and Russia agree to prisoner exchange, ceasefire talks stall', source: 'BBC', sourceIcon: '', summary: 'While a prisoner exchange was agreed, broader ceasefire negotiations remain stalled over territorial disputes.', url: '#', publishedAt: '2026-03-06T16:45:00Z', sentiment: 'neutral', relatedMarketIds: ['mkt-009'] },
  { id: 'news-008', title: 'Solana TVL reaches new ATH of $18B amid DeFi surge', source: 'The Block', sourceIcon: '', summary: 'Solana ecosystem TVL hits a new all-time high driven by Jupiter, Raydium, and new lending protocols.', url: '#', publishedAt: '2026-03-06T14:30:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-008'] },
  { id: 'news-009', title: 'Harris launches 2028 exploratory committee', source: 'CNN', sourceIcon: '', summary: 'Vice President Kamala Harris has officially launched a 2028 presidential exploratory committee, making her the first major Democrat to do so.', url: '#', publishedAt: '2026-03-06T12:00:00Z', sentiment: 'neutral', relatedMarketIds: ['mkt-020'] },
  { id: 'news-010', title: 'NVIDIA reports 180% YoY revenue growth, beats estimates', source: 'WSJ', sourceIcon: '', summary: 'NVIDIA crushed Wall Street expectations with $48B quarterly revenue driven by AI datacenter demand.', url: '#', publishedAt: '2026-03-06T09:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-027'] },
  { id: 'news-011', title: 'TikTok divestiture deadline extended by 6 months', source: 'NYT', sourceIcon: '', summary: 'The Biden administration extends TikTok\'s divestiture deadline to July 2026, citing ongoing negotiations with potential buyers.', url: '#', publishedAt: '2026-03-05T20:00:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-025'] },
  { id: 'news-012', title: 'Neuralink patient demonstrates thought-controlled cursor', source: 'Wired', sourceIcon: '', summary: 'The second Neuralink human trial patient successfully controlled a computer cursor using only thoughts during a live demonstration.', url: '#', publishedAt: '2026-03-05T15:30:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-029'] },
  { id: 'news-013', title: 'Argentina coach hints at Messi for World Cup 2026 squad', source: 'ESPN', sourceIcon: '', summary: 'Argentina national team coach says Messi "is in our plans" for the 2026 FIFA World Cup, boosting team prospects.', url: '#', publishedAt: '2026-03-05T11:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-031'] },
  { id: 'news-014', title: 'XRP hits 3-year high as Ripple settlement rumors swirl', source: 'CoinTelegraph', sourceIcon: '', summary: 'XRP rallied 15% to $4.80 amid rumors of a final SEC-Ripple settlement, boosting ETF approval prospects.', url: '#', publishedAt: '2026-03-05T08:45:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-015'] },
  { id: 'news-015', title: 'Manchester City hit with 12-point deduction after FFP ruling', source: 'Sky Sports', sourceIcon: '', summary: 'The Premier League confirms a 12-point deduction for Manchester City after an independent panel found FFP violations.', url: '#', publishedAt: '2026-03-04T19:00:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-017'] },

  // Additional Ukraine-Russia ceasefire news (mkt-009)
  { id: 'news-016', title: 'Zelenskyy signals willingness to negotiate at G7 summit', source: 'Reuters', sourceIcon: '', summary: 'Ukrainian President Zelenskyy told G7 leaders he is open to direct negotiations with Russia under specific conditions, marking a shift in stance.', url: '#', publishedAt: '2026-03-07T14:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-009'] },
  { id: 'news-017', title: 'Russia deploys additional troops to Zaporizhzhia frontline', source: 'AP', sourceIcon: '', summary: 'Satellite imagery reveals significant Russian military buildup along the Zaporizhzhia front, casting doubt on ceasefire prospects.', url: '#', publishedAt: '2026-03-07T10:30:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-009'] },
  { id: 'news-018', title: 'China proposes 12-point peace plan update for Ukraine conflict', source: 'SCMP', sourceIcon: '', summary: 'Beijing releases an updated peace proposal with new concessions on territorial questions, receiving cautious welcome from both sides.', url: '#', publishedAt: '2026-03-06T08:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-009'] },
  { id: 'news-019', title: 'US announces $2.3B military aid package for Ukraine', source: 'Politico', sourceIcon: '', summary: 'The new aid package includes long-range ATACMS and air defense systems, potentially complicating diplomatic efforts.', url: '#', publishedAt: '2026-03-05T18:30:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-009'] },

  // Additional Trump 2028 news (mkt-001)
  { id: 'news-020', title: 'Trump leads all GOP candidates in 2028 polling by 30+ points', source: 'FiveThirtyEight', sourceIcon: '', summary: 'New national polling shows Trump with a commanding lead over DeSantis, Haley, and other potential Republican challengers.', url: '#', publishedAt: '2026-03-07T12:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-001', 'mkt-011'] },
  { id: 'news-021', title: 'Legal challenges mount as Trump faces new indictment', source: 'NYT', sourceIcon: '', summary: 'Federal prosecutors in DC bring new charges that could complicate Trump\'s 2028 campaign timeline.', url: '#', publishedAt: '2026-03-06T15:00:00Z', sentiment: 'bearish', relatedMarketIds: ['mkt-001'] },

  // Additional Bitcoin news (mkt-002)
  { id: 'news-022', title: 'MicroStrategy buys another $1.5B in Bitcoin, now holds 350K BTC', source: 'CoinDesk', sourceIcon: '', summary: 'MicroStrategy continues its aggressive Bitcoin accumulation strategy under Michael Saylor\'s leadership.', url: '#', publishedAt: '2026-03-07T06:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-002', 'mkt-032'] },
  { id: 'news-023', title: 'Bitcoin mining difficulty hits all-time high amid hash rate surge', source: 'The Block', sourceIcon: '', summary: 'Network hash rate exceeds 800 EH/s as new mining facilities in Paraguay and Ethiopia come online.', url: '#', publishedAt: '2026-03-06T10:00:00Z', sentiment: 'neutral', relatedMarketIds: ['mkt-002'] },

  // Additional ETH staking ETF news (mkt-005)
  { id: 'news-024', title: 'BlackRock files amended S-1 for Ethereum staking ETF', source: 'Bloomberg', sourceIcon: '', summary: 'BlackRock updated its Ethereum ETF filing to include staking rewards, potentially setting a precedent for the industry.', url: '#', publishedAt: '2026-03-07T13:00:00Z', sentiment: 'bullish', relatedMarketIds: ['mkt-005'] },
  { id: 'news-025', title: 'Ethereum Foundation addresses staking centralization concerns', source: 'CoinTelegraph', sourceIcon: '', summary: 'The Foundation proposes protocol changes to limit single-entity staking dominance ahead of potential ETF approval.', url: '#', publishedAt: '2026-03-06T11:00:00Z', sentiment: 'neutral', relatedMarketIds: ['mkt-005'] },
]

export const mockComments: Comment[] = [
  {
    id: 'cmt-001',
    author: 'CryptoWhale',
    authorAvatar: '/cover/1.png',
    content: 'This market is heavily mispriced. Institutional flows suggest a much higher probability. Loading up on YES.',
    timestamp: '2026-03-07T09:30:00Z',
    likes: 42,
    replies: [
      {
        id: 'cmt-001-r1',
        author: 'DegenKing',
        authorAvatar: '/cover/2.png',
        content: 'Disagree. The polling data doesn\'t support this. I\'m fading your trade.',
        timestamp: '2026-03-07T09:45:00Z',
        likes: 18,
        replies: [
          {
            id: 'cmt-001-r1-r1',
            author: 'CryptoWhale',
            authorAvatar: '/cover/1.png',
            content: 'Polls were wrong in 2020 and 2024. Smart money is on YES.',
            timestamp: '2026-03-07T10:00:00Z',
            likes: 31,
            replies: [],
          },
        ],
      },
    ],
  },
  {
    id: 'cmt-002',
    author: 'PredictorX',
    authorAvatar: '/cover/3.png',
    content: 'Chart looks like it\'s forming a bull flag. Breakout above 45c would be significant.',
    timestamp: '2026-03-07T08:15:00Z',
    likes: 27,
    replies: [
      {
        id: 'cmt-002-r1',
        author: 'MarketSage',
        authorAvatar: '/cover/4.png',
        content: 'TA on prediction markets? Bold move. Though the volume profile does look interesting.',
        timestamp: '2026-03-07T08:30:00Z',
        likes: 14,
        replies: [],
      },
    ],
  },
  {
    id: 'cmt-003',
    author: 'AlphaHunter',
    authorAvatar: '/cover/5.png',
    content: 'Just closed my NO position. The recent news flow is too positive to fight the trend.',
    timestamp: '2026-03-07T07:45:00Z',
    likes: 19,
    replies: [],
  },
  {
    id: 'cmt-004',
    author: 'SharpTrader',
    authorAvatar: '/cover/1.png',
    content: 'The order book is heavily skewed towards bids. Someone is accumulating a large position silently.',
    timestamp: '2026-03-06T22:00:00Z',
    likes: 55,
    replies: [
      {
        id: 'cmt-004-r1',
        author: 'OracleVault',
        authorAvatar: '/cover/2.png',
        content: 'Can confirm. I\'ve been watching the depth chart and there\'s a massive bid wall at 40c.',
        timestamp: '2026-03-06T22:30:00Z',
        likes: 23,
        replies: [],
      },
      {
        id: 'cmt-004-r2',
        author: 'NeonTrader',
        authorAvatar: '/cover/3.png',
        content: 'Whale wallet 0x7a3f just moved $250K into this market. Bullish signal.',
        timestamp: '2026-03-06T23:00:00Z',
        likes: 38,
        replies: [],
      },
    ],
  },
  {
    id: 'cmt-005',
    author: 'BasedPredictor',
    authorAvatar: '/cover/4.png',
    content: 'Reminding everyone: this market has 2+ years until resolution. Lots of volatility ahead. Don\'t oversize.',
    timestamp: '2026-03-06T20:15:00Z',
    likes: 67,
    replies: [],
  },
  {
    id: 'cmt-006',
    author: 'QuantDegen',
    authorAvatar: '/cover/5.png',
    content: 'My model puts fair value at 0.39. Current price of 0.42 is slightly overvalued IMO. Small NO position.',
    timestamp: '2026-03-06T18:00:00Z',
    likes: 33,
    replies: [
      {
        id: 'cmt-006-r1',
        author: 'SigmaCapital',
        authorAvatar: '/cover/1.png',
        content: 'What inputs is your model using? Electoral college simulations or national polling?',
        timestamp: '2026-03-06T18:45:00Z',
        likes: 12,
        replies: [],
      },
    ],
  },
]
