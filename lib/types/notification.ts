export type NotificationType =
  | 'trade'
  | 'price_alert'
  | 'market_resolved'
  | 'copy_trade'
  | 'system'
  | 'referral'
  | 'whale_alert'
  | 'deposit'
  | 'withdrawal'
  | 'order_filled'
  | 'order_failed'
  | 'order_cancelled'
  | 'sniper_filled'
  | 'sniper_failed'
  | 'tp_sl_triggered'
  | 'counter_trade'
  | 'resolution_payout'
  | 'resolution_loss'
  | 'mission_completed'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  timestamp: string
  marketId?: string
  actionUrl?: string
  icon?: string
}
