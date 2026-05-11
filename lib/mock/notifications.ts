import type { Notification } from '@/lib/types/notification'

export const mockNotifications: Notification[] = [
  { id: 'notif-001', type: 'trade', title: 'Order Filled', message: 'Your buy order for 2,400 YES shares on "Trump 2028" was filled at 42.0\u00A2', read: false, timestamp: '2026-03-07T10:15:00Z', marketId: 'mkt-001' },
  { id: 'notif-002', type: 'price_alert', title: 'Price Alert Triggered', message: 'ETH Staking ETF market hit your target of 65\u00A2 (YES)', read: false, timestamp: '2026-03-07T09:45:00Z', marketId: 'mkt-005' },
  { id: 'notif-003', type: 'market_resolved', title: 'Market Resolved', message: '"Bitcoin above $100K by Jan 2026" resolved YES. You won $560!', read: false, timestamp: '2026-03-07T09:00:00Z', marketId: 'mkt-r01', actionUrl: '/portfolio' },
  { id: 'notif-004', type: 'copy_trade', title: 'Copy Trade Executed', message: 'CryptoWhale bought 5,000 YES on "Trump 2028". Your copy: 500 YES at 42.0\u00A2', read: false, timestamp: '2026-03-07T08:30:00Z', marketId: 'mkt-001' },
  { id: 'notif-005', type: 'system', title: 'New Markets Available', message: '12 new markets added across Politics and Crypto categories', read: false, timestamp: '2026-03-07T08:00:00Z', actionUrl: '/discover' },
  { id: 'notif-006', type: 'referral', title: 'New Referral Signup', message: 'A new user signed up with your referral code. You earned 500 points!', read: true, timestamp: '2026-03-07T07:30:00Z', actionUrl: '/rewards' },
  { id: 'notif-007', type: 'trade', title: 'Limit Order Placed', message: 'Limit buy order for 2,000 YES on "Brazil World Cup" at 13.0\u00A2', read: true, timestamp: '2026-03-06T22:15:00Z', marketId: 'mkt-012' },
  { id: 'notif-008', type: 'price_alert', title: 'Price Movement', message: 'Solana $500 market moved +5.3% in 24h. Currently at 18.0\u00A2 YES', read: true, timestamp: '2026-03-06T20:00:00Z', marketId: 'mkt-008' },
  { id: 'notif-009', type: 'system', title: 'Maintenance Complete', message: 'Scheduled maintenance is complete. All systems operational.', read: true, timestamp: '2026-03-06T18:00:00Z' },
  { id: 'notif-010', type: 'copy_trade', title: 'Trader You Follow', message: 'Hsaka opened a new position: 6,200 YES on "Ukraine Ceasefire" at 34.0\u00A2', read: true, timestamp: '2026-03-06T16:45:00Z', marketId: 'mkt-009' },
  { id: 'notif-011', type: 'trade', title: 'Order Cancelled', message: 'Your limit order for 500 YES on "SpaceX Orbit" was cancelled', read: true, timestamp: '2026-03-06T14:30:00Z', marketId: 'mkt-003' },
  { id: 'notif-012', type: 'market_resolved', title: 'Market Resolved', message: '"Dems win VA Governor 2025" resolved NO. You won $825!', read: true, timestamp: '2026-03-06T12:00:00Z', marketId: 'mkt-r02', actionUrl: '/portfolio' },
  { id: 'notif-013', type: 'referral', title: 'Referral Bonus', message: 'Your referral earned their first trade. Bonus 200 points added!', read: true, timestamp: '2026-03-06T10:15:00Z', actionUrl: '/rewards' },
  { id: 'notif-014', type: 'system', title: 'Weekly Report', message: 'Your weekly trading summary is ready. PnL: +$423, Win Rate: 67%', read: true, timestamp: '2026-03-05T09:00:00Z', actionUrl: '/portfolio' },
  { id: 'notif-015', type: 'price_alert', title: 'Volume Spike', message: 'XRP ETF market volume spiked 340% in the last hour', read: true, timestamp: '2026-03-05T07:30:00Z', marketId: 'mkt-015' },
  { id: 'notif-016', type: 'trade', title: 'Order Filled', message: 'Your buy order for 3,200 YES on "BTC $150K" was filled at 35.0\u00A2', read: true, timestamp: '2026-03-04T15:20:00Z', marketId: 'mkt-002' },
  { id: 'notif-017', type: 'copy_trade', title: 'Copy Trade Alert', message: 'GCR Capital sold 2,800 NO on "DeSantis GOP" at 71.0\u00A2. Auto-copy disabled.', read: true, timestamp: '2026-03-04T11:00:00Z', marketId: 'mkt-011' },
  { id: 'notif-018', type: 'system', title: 'Feature Update', message: 'New: Depth charts and price alerts are now available for all markets', read: true, timestamp: '2026-03-03T14:00:00Z' },
  { id: 'notif-019', type: 'market_resolved', title: 'Market Voided', message: '"Apple AR Glasses Q1 2026" was voided due to ambiguous criteria. Funds returned.', read: true, timestamp: '2026-03-02T10:30:00Z' },
  { id: 'notif-020', type: 'referral', title: 'Tier Upgrade', message: 'Congratulations! You reached Silver tier. Enjoy 10% fee discount.', read: true, timestamp: '2026-03-01T08:00:00Z', actionUrl: '/rewards' },
]
