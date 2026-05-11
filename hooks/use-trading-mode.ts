export function useTradingMode() {
  return {
    isDemo: false,
    isTestnet: false,
    isLive: true,
    tradingMode: "live",
  }
}
