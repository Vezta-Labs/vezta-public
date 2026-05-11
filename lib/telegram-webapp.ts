export function getTelegramUser(): TelegramUser | null {
  if (typeof window === 'undefined') return null;
  const webApp = (window as any).Telegram?.WebApp;
  if (!webApp?.initData) return null;
  return webApp.initDataUnsafe?.user ?? null;
}

export function getInitData(): string | null {
  if (typeof window === 'undefined') return null;
  const webApp = (window as any).Telegram?.WebApp;
  return webApp?.initData ?? null;
}

export function getThemeParams(): Record<string, string> | null {
  if (typeof window === 'undefined') return null;
  const webApp = (window as any).Telegram?.WebApp;
  return webApp?.themeParams ?? null;
}

export function expandMiniApp(): void {
  if (typeof window === 'undefined') return;
  const webApp = (window as any).Telegram?.WebApp;
  webApp?.expand?.();
}

export function closeMiniApp(): void {
  if (typeof window === 'undefined') return;
  const webApp = (window as any).Telegram?.WebApp;
  webApp?.close?.();
}

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}