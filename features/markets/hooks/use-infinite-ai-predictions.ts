import { useInfiniteQuery, keepPreviousData } from "@tanstack/react-query"
import { getAiPredictions } from "@/lib/api/gen/client/getAiPredictions"
import type { GetAiPredictionsQueryParams } from "@/lib/api/gen/models/GetAiPredictions"

const PAGE_SIZE = 20

export function useInfiniteAiPredictions(
  params?: Omit<GetAiPredictionsQueryParams, "cursor" | "limit">,
) {
  return useInfiniteQuery({
    queryKey: [{ url: "/api/v1/ai-predictions", scope: "infinite" }, params],
    queryFn: async ({ pageParam, signal }) => {
      return getAiPredictions(
        { ...params, limit: PAGE_SIZE, cursor: pageParam ?? undefined },
        { signal },
      )
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => {
      if (!lastPage.predictions || lastPage.predictions.length < PAGE_SIZE) {
        return undefined
      }
      return (lastPage.cursor as unknown as string | null) ?? undefined
    },
    placeholderData: keepPreviousData,
  })
}
