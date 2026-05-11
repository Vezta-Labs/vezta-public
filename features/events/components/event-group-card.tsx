"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { formatUsd } from "@/lib/utils"
import type { EventGroup } from "@/lib/types"

export function EventGroupCard({ event }: { event: EventGroup }) {
  const [imgError, setImgError] = useState(false)

  return (
    <Link
      href={`/event/${event.slug}`}
      className="bg-card border border-border rounded-sm overflow-hidden hover:border-primary/50 transition-colors group"
    >
      <div className="relative h-36 overflow-hidden">
        {event.imageUrl && !imgError ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-secondary" />
        )}
        <Badge
          variant="secondary"
          className="absolute top-2 right-2 text-xs"
        >
          {event.category}
        </Badge>
      </div>
      <div className="p-4 space-y-3">
        <h3 className="font-semibold line-clamp-1">{event.title}</h3>
        <p className="text-xs text-muted-foreground line-clamp-2">
          {event.description}
        </p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{event.outcomes.length} outcomes</span>
          <span className="font-mono">{formatUsd(event.totalVolume)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Closes{" "}
          {new Date(event.closesAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>
    </Link>
  )
}
