"use client"

import { useState } from "react"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { formatUsd } from "@/lib/utils"
import type { EventGroup } from "@/lib/types"
import { CalendarDays, DollarSign } from "lucide-react"

export function EventDetailHeader({ event }: { event: EventGroup }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="flex gap-6">
      <div className="relative h-32 w-48 rounded-sm overflow-hidden shrink-0 bg-secondary">
        {event.imageUrl && !imgError ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="192px"
            className="object-cover"
            onError={() => setImgError(true)}
          />
        ) : null}
      </div>
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            {event.category}
          </Badge>
          <Badge
            variant="outline"
            className="text-xs capitalize border-success text-success"
          >
            {event.status}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold">{event.title}</h1>
        <p className="text-sm text-muted-foreground">{event.description}</p>
        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 font-mono">
            <DollarSign className="h-3.5 w-3.5" />
            {formatUsd(event.totalVolume)} volume
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            Closes{" "}
            {new Date(event.closesAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </div>
    </div>
  )
}
