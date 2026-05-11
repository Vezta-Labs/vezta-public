"use client"

import { useState, useEffect, useRef, useMemo } from "react"

interface DripFeedOptions {
  /** Items shown immediately on first load (default: 20) */
  initialCount?: number
  /** Min ms between drips (default: 3000) */
  dripIntervalMin?: number
  /** Max ms between drips (default: 6000) */
  dripIntervalMax?: number
  /** Max items in visible list (default: 50) */
  maxVisible?: number
  /** When this changes, the drip feed resets completely */
  resetKey?: string
}

/**
 * Drip-feed hook: shows items gradually to create a "live activity" feeling.
 *
 * - On first load, shows `initialCount` items immediately
 * - Remaining items go into a queue
 * - Every 3-6s (randomized), one item drips from queue into visible list
 * - When sourceItems updates with new items, they're queued automatically
 * - When `resetKey` changes, everything resets and re-initializes
 */
export function useDripFeed<T>(
  sourceItems: T[],
  getKey: (item: T) => string,
  options: DripFeedOptions = {},
): {
  visibleItems: T[]
  newItemIds: Set<string>
  queueSize: number
} {
  const {
    initialCount = 20,
    dripIntervalMin = 3000,
    dripIntervalMax = 6000,
    maxVisible = 50,
    resetKey = "",
  } = options

  const [visibleKeys, setVisibleKeys] = useState<string[]>([])
  const [newItemIds, setNewItemIds] = useState<Set<string>>(new Set())
  const [queueSize, setQueueSize] = useState(0)

  const queueRef = useRef<string[]>([])
  const seenKeysRef = useRef<Set<string>>(new Set())
  const initializedRef = useRef(false)
  const itemStoreRef = useRef<Map<string, T>>(new Map())
  const getKeyRef = useRef(getKey)
  getKeyRef.current = getKey
  const prevResetKeyRef = useRef(resetKey)

  // Reset when resetKey changes
  useEffect(() => {
    if (resetKey !== prevResetKeyRef.current) {
      prevResetKeyRef.current = resetKey
      initializedRef.current = false
      seenKeysRef.current = new Set()
      queueRef.current = []
      itemStoreRef.current = new Map()
      setVisibleKeys([])
      setNewItemIds(new Set())
      setQueueSize(0)
    }
  }, [resetKey])

  // Process source items changes
  useEffect(() => {
    if (sourceItems.length === 0) return
    const gk = getKeyRef.current

    // Update item store with latest data
    for (const item of sourceItems) {
      itemStoreRef.current.set(gk(item), item)
    }

    if (!initializedRef.current) {
      // First load: show initialCount, queue rest
      const allKeys = sourceItems.map(gk)
      const showKeys = allKeys.slice(0, initialCount)
      const queueKeys = allKeys.slice(initialCount)

      setVisibleKeys(showKeys)
      queueRef.current = queueKeys
      setQueueSize(queueKeys.length)
      seenKeysRef.current = new Set(allKeys)
      initializedRef.current = true
      return
    }

    // Queue genuinely new items (prepend so newest drip first)
    const newKeys: string[] = []
    for (const item of sourceItems) {
      const key = gk(item)
      if (!seenKeysRef.current.has(key)) {
        seenKeysRef.current.add(key)
        newKeys.push(key)
      }
    }
    if (newKeys.length > 0) {
      queueRef.current = [...newKeys, ...queueRef.current]
      setQueueSize(queueRef.current.length)
    }
  }, [sourceItems, initialCount])

  // Drip timer with randomized intervals
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>
    let mounted = true

    const scheduleDrip = () => {
      const interval =
        dripIntervalMin + Math.random() * (dripIntervalMax - dripIntervalMin)
      timeoutId = setTimeout(drip, interval)
    }

    const drip = () => {
      if (!mounted) return
      if (queueRef.current.length === 0) {
        scheduleDrip()
        return
      }

      const key = queueRef.current.shift()!
      setQueueSize(queueRef.current.length)

      // Prepend to visible list (newest at top)
      setVisibleKeys((prev) => [key, ...prev].slice(0, maxVisible))

      // Mark as new for glow animation (2.5s)
      setNewItemIds((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })
      setTimeout(() => {
        if (!mounted) return
        setNewItemIds((prev) => {
          const next = new Set(prev)
          next.delete(key)
          return next
        })
      }, 2500)

      scheduleDrip()
    }

    // Start first drip after a short random delay
    const initialDelay = 1500 + Math.random() * 2000
    timeoutId = setTimeout(drip, initialDelay)

    return () => {
      mounted = false
      clearTimeout(timeoutId)
    }
  }, [dripIntervalMin, dripIntervalMax, maxVisible, resetKey])

  // Build visible items from keys, using store for latest data
  const visibleItems = useMemo(() => {
    const store = itemStoreRef.current
    const gk = getKeyRef.current
    // Update store with current sourceItems for freshness
    for (const item of sourceItems) {
      store.set(gk(item), item)
    }
    return visibleKeys
      .map((key) => store.get(key))
      .filter((item): item is T => item !== undefined)
  }, [visibleKeys, sourceItems])

  return { visibleItems, newItemIds, queueSize }
}
