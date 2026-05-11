export type Tier = 'LEGENDARY' | 'STRONG' | 'SOLID' | 'NEUTRAL' | 'ROUGH'

export const TIER_ACCENT_COLOR: Record<Tier, string> = {
  LEGENDARY: '#FFD700',
  STRONG:    '#D4FF2B', // primary lime
  SOLID:     '#22C55E',
  NEUTRAL:   '#A3A3A3',
  ROUGH:     '#EF4444',
}
