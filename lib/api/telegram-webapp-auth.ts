import { setAccessToken, persistRefreshToken, setBetaAccess } from './auth';
import { getInitData } from '../telegram-webapp';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export interface TelegramAuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    walletAddress: string;
    displayName: string | null;
    avatarUrl: string | null;
    tier: string;
    accountTier: string;
    onboardingComplete: boolean;
    authMethod?: string;
    email?: string | null;
  };
  isNewUser: boolean;
}

export async function telegramWebAppAuth(): Promise<TelegramAuthResult> {
  const initData = getInitData();
  if (!initData) {
    throw new Error('Telegram WebApp not available');
  }

  const res = await fetch(`${API_URL}/auth/telegram-webapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ initData }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Telegram auth failed' }));
    throw new Error(err.message || err.code || 'Telegram auth failed');
  }

  const data: TelegramAuthResult = await res.json();
  setAccessToken(data.accessToken, data.user);
  if (data.refreshToken) persistRefreshToken(data.refreshToken);
  return data;
}

export async function googleTelegramAuth(idToken: string): Promise<TelegramAuthResult> {
  const initData = getInitData();
  if (!initData) {
    throw new Error('Telegram WebApp not available');
  }

  const res = await fetch(`${API_URL}/auth/google-telegram`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ idToken, initData }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Google Telegram auth failed' }));
    throw new Error(err.message || err.code || 'Google Telegram auth failed');
  }

  const data: TelegramAuthResult = await res.json();
  setAccessToken(data.accessToken, data.user);
  if (data.refreshToken) persistRefreshToken(data.refreshToken);
  return data;
}