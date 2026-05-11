import { useInfiniteQuery } from "@tanstack/react-query"
import { getMarkets } from "@/lib/api/gen/client/getMarkets"
import type { GetMarketsQueryParams } from "@/lib/api/gen/models/GetMarkets"

const PAGE_SIZE = 50

export function useInfiniteMarkets(params?: Omit<GetMarketsQueryParams, "cursor" | "limit">) {
  return useInfiniteQuery({
    queryKey: [{ url: "/api/v1/markets", scope: "infinite" }, params],
    queryFn: async ({ pageParam, signal }) => {
      return getMarkets(
        { ...params, limit: PAGE_SIZE, cursor: pageParam ?? undefined },
        { signal },
      )
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => {
      // cursor is typed as object | null by Kubb but is actually a string
      return (lastPage.cursor as string | null) ?? undefined
    },
    // Intentionally no placeholderData: when the source filter switches
    // (All → Polymarket → Kalshi), we want the table to flip to its loading
    // skeleton immediately rather than keep showing the previous source's
    // rows until the new fetch resolves.
  })
}
