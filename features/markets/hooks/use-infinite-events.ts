import { useInfiniteQuery, keepPreviousData } from "@tanstack/react-query"
import { getEvents } from "@/lib/api/gen/client/getEvents"
import type { GetEventsQueryParams } from "@/lib/api/gen/models/GetEvents"

const PAGE_SIZE = 20

export function useInfiniteEvents(
  options?: Omit<GetEventsQueryParams, "offset" | "limit"> & { enabled?: boolean },
) {
  const { enabled = true, ...params } = options ?? {}
  return useInfiniteQuery({
    queryKey: [{ url: "/api/v1/events", scope: "infinite" }, params],
    queryFn: async ({ pageParam, signal }) => {
      return getEvents(
        { ...params, limit: PAGE_SIZE, offset: pageParam ?? 0 },
        { signal },
      )
    },
    initialPageParam: 0 as number,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      // If we got fewer than PAGE_SIZE, there are no more
      if (lastPage.events.length < PAGE_SIZE) return undefined
      return (lastPageParam ?? 0) + PAGE_SIZE
    },
    enabled,
    placeholderData: keepPreviousData,
  })
}
