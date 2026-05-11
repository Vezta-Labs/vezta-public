// [proprietary]

export interface AuthUser {
  id: string
  walletAddress: string
  displayName: string | null
  avatarUrl: string | null
  tier: string
  accountTier: string
  onboardingComplete: boolean
  authMethod?: string
  betaAccess?: boolean
  email?: string | null
}

export interface VerifyResponse {
  accessToken: string
  refreshToken?: string
  user: AuthUser
  betaAccess?: boolean
}

export function persistRefreshToken(_token: string | null): void {
  // [proprietary]
}

export function onAuthChange(_listener: (authenticated: boolean, user?: AuthUser | null) => void): () => void {
  // [proprietary]
  return () => {}
}

export function getAccessToken(): string | null {
  // [proprietary]
  return null
}

export function setAccessToken(_token: string | null, _user?: AuthUser | null): void {
  // [proprietary]
}

export function setBetaAccess(_hasBeta: boolean): void {
  // [proprietary]
}

export function isAuthenticated(): boolean {
  // [proprietary]
  return false
}

export function handleSessionExpired(): void {
  // [proprietary]
}

export async function refreshAccessToken(): Promise<AuthUser | null> {
  // [proprietary]
  return null
}

export async function logout(): Promise<void> {
  // [proprietary]
}

export async function googleAuth(_payload: {
  accessToken: string
  deviceFingerprint?: string | null
}): Promise<VerifyResponse> {
  // [proprietary]
  throw new Error("Not implemented")
}

export async function activateKey(_payload: {
  accessKey: string
  deviceFingerprint?: string | null
  referralCode?: string | null
}): Promise<{ valid: boolean; betaAccess?: boolean; referrerAddress?: string }> {
  // [proprietary]
  throw new Error("Not implemented")
}
