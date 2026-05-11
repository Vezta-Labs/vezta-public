"use client"

import { useState, useMemo, useCallback } from "react"
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"

type SortDir = "asc" | "desc"

export function useSort<K extends string>(defaultKey: K, defaultDir: SortDir = "desc") {
  const [sortKey, setSortKey] = useState<K>(defaultKey)
  const [sortDir, setSortDir] = useState<SortDir>(defaultDir)

  const toggle = useCallback(
    (key: K) => {
      if (sortKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"))
      } else {
        setSortKey(key)
        setSortDir("desc")
      }
    },
    [sortKey]
  )

  function sorted<T>(items: T[], accessor: (item: T, key: K) => number | string): T[] {
    return [...items].sort((a, b) => {
      const aVal = accessor(a, sortKey)
      const bVal = accessor(b, sortKey)
      const cmp = typeof aVal === "number" && typeof bVal === "number"
        ? aVal - bVal
        : String(aVal).localeCompare(String(bVal))
      return sortDir === "asc" ? cmp : -cmp
    })
  }

  return { sortKey, sortDir, toggle, sorted }
}

export function SortHeader<K extends string>({
  label,
  sortKey: columnKey,
  currentKey,
  currentDir,
  onSort,
  align = "right",
  className,
}: {
  label: string
  sortKey: K
  currentKey: K
  currentDir: SortDir
  onSort: (key: K) => void
  align?: "left" | "right" | "center"
  className?: string
}) {
  const isActive = currentKey === columnKey
  const alignClass = align === "left" ? "text-left" : align === "center" ? "text-center" : "text-right"

  return (
    <th
      className={cn(
        "px-2 py-1.5 font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors group",
        alignClass,
        isActive && "text-foreground",
        className
      )}
      onClick={() => onSort(columnKey)}
    >
      <span className="inline-flex items-center gap-0.5">
        {label}
        <SortIcon isActive={isActive} dir={currentDir} />
      </span>
    </th>
  )
}

function SortIcon({ isActive, dir }: { isActive: boolean; dir: SortDir }) {
  if (!isActive) {
    return <ChevronsUpDown className="h-3 w-3 opacity-0 group-hover:opacity-40 transition-opacity" />
  }
  return dir === "asc" ? (
    <ChevronUp className="h-3 w-3 text-primary" />
  ) : (
    <ChevronDown className="h-3 w-3 text-primary" />
  )
}
