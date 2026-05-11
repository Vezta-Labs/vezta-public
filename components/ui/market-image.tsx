"use client"

import { useState, useEffect, type ReactNode } from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"

export function MarketImage({
  src,
  size = 36,
  className,
  fallback,
}: {
  src?: string | null
  size?: number
  className?: string
  fallback?: ReactNode
}) {
  const [unoptimized, setUnoptimized] = useState(false)
  const [error, setError] = useState(false)

  // Reset state when src changes
  useEffect(() => {
    setUnoptimized(false)
    setError(false)
  }, [src])

  const showImage = !!src && !error

  return (
    <div
      className={cn(
        "rounded-md bg-secondary overflow-hidden",
        showImage && "relative",
        className
      )}
      style={{ width: size, height: size }}
    >
      {showImage ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={`${size}px`}
          className="object-cover"
          unoptimized={unoptimized}
          onError={() => {
            if (!unoptimized) {
              setUnoptimized(true)
            } else {
              setError(true)
            }
          }}
        />
      ) : (
        fallback ?? null
      )}
    </div>
  )
}
