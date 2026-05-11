"use client"

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react"
import { useSetAtom } from "jotai"
import { useQueryClient } from "@tanstack/react-query"
import { wsClient, WsClient } from "./client"
import {
  wsStatusAtom,
  marketPriceAtomFamily,
  orderbookAtomFamily,
  marketTradesAtomFamily,
  marketHoldersAtomFamily,
  userOrdersAtom,
  notificationsAtom,
  userTransactionsAtom,
  monitorSignalsAtom,
  userPortfolioAtom,
  userCopyTradeAtom,
  type MarketPriceUpdate,
  type OrderBookUpdate,
  type MarketTrade,
  type MarketHoldersUpdate,
  type UserOrderUpdate,
  type LiveNotification,
  type TransactionUpdate,
  type MonitorSignal,
  type PortfolioUpdate,
  type CopyTradeEvent,
  cryptoPriceAtomFamily,
  type CryptoPriceUpdate,
} from "./atoms"
import { isAuthenticated, onAuthChange } from "@/lib/api/auth"
import { NotificationToastListener } from "./notification-toast"

const WsContext = createContext<WsClient>(wsClient)

export function useWs() {
  return useContext(WsContext)
}

export function WsProvider({ children }: { children: ReactNode }) {
  const setStatus = useSetAtom(wsStatusAtom)
  const setUserOrders = useSetAtom(userOrdersAtom)
  const setNotifications = useSetAtom(notificationsAtom)
  const setTransactions = useSetAtom(userTransactionsAtom)
  const setMonitorSignals = useSetAtom(monitorSignalsAtom)
  const setPortfolio = useSetAtom(userPortfolioAtom)
  const setCopyTrade = useSetAtom(userCopyTradeAtom)
  const queryClient = useQueryClient()
  const cleanupRef = useRef<(() => void)[]>([])

  useEffect(() => {
    // Track connection status
    const unsub = wsClient.onStatus(setStatus)
    cleanupRef.current.push(unsub)

    // Connect when authenticated
    if (isAuthenticated()) {
      wsClient.connect()
    }

    // Reconnect on auth state change
    const unsubAuth = onAuthChange((authenticated) => {
      if (authenticated) {
        wsClient.disconnect()
        wsClient.connect()
      } else {
        wsClient.disconnect()
      }
    })
    cleanupRef.current.push(unsubAuth)

    // Global subscriptions (for authenticated users)
    const unsubOrders = wsClient.subscribe("user:orders", (data) => {
      setUserOrders((prev) => {
        const update = data as UserOrderUpdate
        const idx = prev.findIndex((o) => o.orderId === update.orderId)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = update
          return next
        }
        return [update, ...prev]
      })
    })
    cleanupRef.current.push(unsubOrders)

    const unsubNotifications = wsClient.subscribe("user:notifications", (data) => {
      const payload = data as { notification: LiveNotification; unreadCount: number }
      if (payload.notification) {
        setNotifications((prev) => [payload.notification, ...prev].slice(0, 50))
      }
    })
    cleanupRef.current.push(unsubNotifications)

    const unsubTransactions = wsClient.subscribe("user:transactions", (data) => {
      const update = data as TransactionUpdate
      setTransactions((prev) => {
        const idx = prev.findIndex((t) => t.transactionId === update.transactionId)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = update
          return next
        }
        return [update, ...prev].slice(0, 50)
      })
      // Only refresh balances + history on terminal status changes (confirmed/completed/failed),
      // not every update. Invalidating both keeps the deposit modal "Confirmed" state and
      // the transactions table in sync without bespoke per-screen polling.
      if (update.status === 'confirmed' || update.status === 'completed' || update.status === 'failed') {
        queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/wallet/sub-wallets' }] })
        queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/account/transactions' }] })
      }
    })
    cleanupRef.current.push(unsubTransactions)

    const unsubMonitor = wsClient.subscribe("monitor:signals", (data) => {
      setMonitorSignals((prev) => [data as MonitorSignal, ...prev].slice(0, 50))
    })
    cleanupRef.current.push(unsubMonitor)

    const unsubPortfolio = wsClient.subscribe("user:portfolio", (data) => {
      setPortfolio(data as PortfolioUpdate)
    })
    cleanupRef.current.push(unsubPortfolio)

    const unsubCopyTrade = wsClient.subscribe("user:copy-trade", (data) => {
      setCopyTrade((prev) => [data as CopyTradeEvent, ...prev].slice(0, 50))
    })
    cleanupRef.current.push(unsubCopyTrade)

    return () => {
      cleanupRef.current.forEach((fn) => fn())
      cleanupRef.current = []
      wsClient.disconnect()
    }
  }, [setStatus, setUserOrders, setNotifications, setTransactions, setMonitorSignals, setPortfolio, setCopyTrade, queryClient])

  return (
    <WsContext.Provider value={wsClient}>
      <NotificationToastListener />
      {children}
    </WsContext.Provider>
  )
}

// Hook for subscribing to market-specific real-time data.
//
// All four channel writes are coalesced behind a single requestAnimationFrame
// flush — multiple WS messages that arrive inside the same 16ms frame collapse
// into one render. This is the difference between "page feels alive" and "page
// jitters" once the backend tightens its throttle for short-duration markets.
// Latest-write-wins for price/orderbook/holders; trades buffer in arrival
// order so the live tape doesn't drop fills under burst load.
export function useMarketSubscription(marketId: string | undefined) {
  const ws = useWs()
  const setPrice = useSetAtom(marketPriceAtomFamily(marketId ?? ""))
  const setOrderbook = useSetAtom(orderbookAtomFamily(marketId ?? ""))
  const setTrades = useSetAtom(marketTradesAtomFamily(marketId ?? ""))
  const setHolders = useSetAtom(marketHoldersAtomFamily(marketId ?? ""))

  useEffect(() => {
    if (!marketId) return

    let pendingPrice: MarketPriceUpdate | null = null
    let pendingBook: OrderBookUpdate | null = null
    let pendingHolders: MarketHoldersUpdate | null = null
    let pendingTrades: MarketTrade[] = []
    let rafId: number | null = null

    const flush = () => {
      rafId = null
      if (pendingPrice) {
        setPrice(pendingPrice)
        pendingPrice = null
      }
      if (pendingBook) {
        setOrderbook(pendingBook)
        pendingBook = null
      }
      if (pendingHolders) {
        setHolders(pendingHolders)
        pendingHolders = null
      }
      if (pendingTrades.length > 0) {
        const batch = pendingTrades
        pendingTrades = []
        // Newest-first; cap to 200 so the live tape stays bounded.
        setTrades((prev) => [...batch.reverse(), ...prev].slice(0, 200))
      }
    }

    const schedule = () => {
      if (rafId !== null) return
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(flush)
      } else {
        rafId = setTimeout(flush, 16) as unknown as number
      }
    }

    const unsubs: (() => void)[] = []

    unsubs.push(
      ws.subscribe(`market:prices:${marketId}`, (data) => {
        pendingPrice = data as MarketPriceUpdate
        schedule()
      }),
    )

    unsubs.push(
      ws.subscribe(`market:orderbook:${marketId}`, (data) => {
        pendingBook = data as OrderBookUpdate
        schedule()
      }),
    )

    unsubs.push(
      ws.subscribe(`market:trades:${marketId}`, (data) => {
        pendingTrades.push(data as MarketTrade)
        schedule()
      }),
    )

    unsubs.push(
      ws.subscribe(`market:holders:${marketId}`, (data) => {
        pendingHolders = data as MarketHoldersUpdate
        schedule()
      }),
    )

    return () => {
      if (rafId !== null) {
        if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId)
        else clearTimeout(rafId as unknown as ReturnType<typeof setTimeout>)
        rafId = null
      }
      unsubs.forEach((fn) => fn())
    }
  }, [marketId, ws, setPrice, setOrderbook, setTrades, setHolders])
}

// Hook for subscribing to real-time crypto price feed (BTC, ETH, SOL, XRP)
export function useCryptoPriceSubscription(symbol: string | undefined) {
  const ws = useWs()
  const setCryptoPrice = useSetAtom(cryptoPriceAtomFamily(symbol ?? ""))

  useEffect(() => {
    if (!symbol) return

    const unsub = ws.subscribe("crypto:prices", (data) => {
      const update = data as CryptoPriceUpdate
      if (update.symbol === symbol) {
        setCryptoPrice(update)
      }
    })

    return unsub
  }, [symbol, ws, setCryptoPrice])
}
