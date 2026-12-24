// src/utils/clientBrowser.ts
let cachedBrowserHeader: string | null | undefined;

export async function getClientBrowserHeader(): Promise<string | null> {
  if (cachedBrowserHeader !== undefined) {
    return cachedBrowserHeader;
  }

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    cachedBrowserHeader = null;
    return null;
  }

  try {
    const nav = navigator as Navigator & {
      brave?: { isBrave?: () => Promise<boolean> };
    };
    if (nav.brave && typeof nav.brave.isBrave === 'function') {
      const isBrave = await nav.brave.isBrave();
      if (isBrave) {
        cachedBrowserHeader = 'Brave';
        return cachedBrowserHeader;
      }
    }
  } catch {
    // Ignorar si el navegador bloquea la detección
  }

  cachedBrowserHeader = null;
  return null;
}