import { marketHandlers } from './markets'
import { marketDetailHandlers } from './market-detail'
import { userHandlers } from './user'
import { portfolioHandlers } from './portfolio'
import { rewardsHandlers } from './rewards'
import { notificationsHandlers } from './notifications'
import { leaderboardHandlers } from './leaderboard'
import { alertsHandlers } from './alerts'
import { commentsHandlers } from './comments'
import { eventsHandlers } from './events'
import { cryptoPricesHandlers } from './crypto-prices'
import { tradingHandlers } from './trading'
import { sniperHandlers } from './sniper'
import { mergeSplitHandlers } from './merge-split'
import { shareCardHandlers } from './share-card'
import { trackerHandlers } from './tracker'
import { externalHandlers } from './external'
import { walletHandlers } from './wallet'

export const handlers = [
  ...marketHandlers,
  ...marketDetailHandlers,
  ...userHandlers,
  ...portfolioHandlers,
  ...rewardsHandlers,
  ...notificationsHandlers,
  ...leaderboardHandlers,
  ...alertsHandlers,
  ...commentsHandlers,
  ...eventsHandlers,
  ...cryptoPricesHandlers,
  ...tradingHandlers,
  ...sniperHandlers,
  ...mergeSplitHandlers,
  ...shareCardHandlers,
  ...trackerHandlers,
  ...externalHandlers,
  ...walletHandlers,
]
