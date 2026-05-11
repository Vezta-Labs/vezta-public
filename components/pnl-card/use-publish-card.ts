"use client"

import { useCallback, useRef, useState } from "react"
import { usePublishShareCard } from "@/lib/api/gen/hooks/shareCardController/usePublishShareCard"
import type { PublishShareCardResponseDto } from "@/lib/api/gen/models/PublishShareCardResponseDto"
import type { ShareCardDataQueryDto } from "@/lib/api/gen/models/ShareCardDataQueryDto"

export interface PublishInput {
  meta: ShareCardDataQueryDto
  variantId: string
  clientTier?: string
  blob: Blob
}

export interface UsePublishCardResult {
  publishAsync: (input: PublishInput) => Promise<PublishShareCardResponseDto>
  isPublishing: boolean
  error: Error | null
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error("FileReader failed"))
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== "string") {
        reject(new Error("Unexpected FileReader result"))
        return
      }
      const comma = result.indexOf(",")
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.readAsDataURL(blob)
  })
}

function metaCacheKey(meta: ShareCardDataQueryDto, variantId: string): string {
  return JSON.stringify({
    t: meta.type,
    tf: meta.timeframe ?? null,
    p: meta.positionId ?? null,
    m: meta.marketId ?? null,
    s: meta.subjectAddress ?? null,
    v: variantId,
  })
}

/**
 * Wraps the generated publish mutation with:
 *  - blob → base64 conversion
 *  - idempotent caching on (meta + variantId) so consecutive shares don't
 *    re-upload the same image
 */
export function usePublishCard(): UsePublishCardResult {
  const mutation = usePublishShareCard()
  const [error, setError] = useState<Error | null>(null)
  const cacheRef = useRef<Map<string, PublishShareCardResponseDto>>(new Map())
  const inflightRef = useRef<Map<string, Promise<PublishShareCardResponseDto>>>(
    new Map(),
  )

  const publishAsync = useCallback(
    async (input: PublishInput): Promise<PublishShareCardResponseDto> => {
      const key = metaCacheKey(input.meta, input.variantId)
      const cached = cacheRef.current.get(key)
      if (cached) return cached
      const existing = inflightRef.current.get(key)
      if (existing) return existing

      const run = (async () => {
        try {
          const image = await blobToBase64(input.blob)
          const response = await mutation.mutateAsync({
            data: {
              image,
              meta: input.meta,
              variantId: input.variantId,
              clientTier: input.clientTier,
            },
          })
          cacheRef.current.set(key, response)
          setError(null)
          return response
        } catch (err) {
          const asError =
            err instanceof Error ? err : new Error("Failed to publish card")
          setError(asError)
          throw asError
        } finally {
          inflightRef.current.delete(key)
        }
      })()

      inflightRef.current.set(key, run)
      return run
    },
    [mutation],
  )

  return {
    publishAsync,
    isPublishing: mutation.isPending,
    error,
  }
}
