"use client"

import { useQuery, useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api/client"
import { useAuth } from "@/providers/auth-provider"

interface DflowKycVerifyResponse {
  verified: boolean
}

interface DflowDeepLinkResponse {
  deepLink: string
}

export function useDflowKyc() {
  const { isAuthenticated } = useAuth()

  const { data, isLoading } = useQuery({
    queryKey: ["dflow-kyc-status"],
    queryFn: () => api.get<DflowKycVerifyResponse>("/kyc/dflow/verify"),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const { mutateAsync: triggerVerification, isPending: isTriggering } = useMutation({
    mutationFn: async ({ email }: { email?: string } = {}) => {
      const result = await api.post<DflowDeepLinkResponse>("/kyc/dflow/start-verification", {
        redirectUri: typeof window !== "undefined" ? window.location.href : "",
        ...(email ? { email } : {}),
      })

      if (typeof window !== "undefined") {
        window.location.href = result.deepLink
      }

      return result
    },
  })

  return {
    isVerified: data?.verified ?? false,
    isLoading,
    triggerVerification,
    isTriggering,
  }
}
