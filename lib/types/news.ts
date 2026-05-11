export interface NewsItem {
  id: string
  title: string
  source: string
  sourceIcon: string
  summary: string
  url: string
  publishedAt: string
  sentiment: 'bullish' | 'bearish' | 'neutral'
  relatedMarketIds: string[]
}

export interface Comment {
  id: string
  author: string
  authorAvatar: string
  content: string
  timestamp: string
  likes: number
  liked?: boolean
  replies: Comment[]
}
