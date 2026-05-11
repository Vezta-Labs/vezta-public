let cachedFingerprint: string | null = null;

export async function getDeviceFingerprint(): Promise<string | null> {
  if (cachedFingerprint) return cachedFingerprint;

  try {
    const { getFingerprint } = await import('@thumbmarkjs/thumbmarkjs');
    cachedFingerprint = await getFingerprint();
    return cachedFingerprint;
  } catch (error) {
    console.warn('Failed to generate device fingerprint:', error);
    return null;
  }
}
