// Install-as-app and offline support (the service worker itself is sw/sw.js).
import { useSyncExternalStore } from 'react';

declare const __DATA_FILES__: string[];
const DATA_CACHE = 'hnl-data-v1'; // must match sw/sw.js
const DATA_FILES: string[] = __DATA_FILES__;

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(l => l());

export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Ask the browser not to evict the saved progress under storage pressure. */
export async function requestPersist() {
  try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; }
}

export function setupPwa() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as InstallEvent; notify(); });
  window.addEventListener('appinstalled', () => { deferred = null; notify(); requestPersist(); });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ }); });
  }
  // An installed app keeps its storage on all browsers that support it (incl. iOS home-screen apps).
  if (isStandalone()) requestPersist();
}

export function usePwa() {
  const canInstall = useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => !!deferred);
  return {
    canInstall,
    installed: isStandalone(),
    install: async () => { if (!deferred) return false; await deferred.prompt(); const { outcome } = await deferred.userChoice; deferred = null; notify(); return outcome === 'accepted'; },
  };
}

const dataUrl = (f: string) => new URL(`data/${f}`, document.baseURI).href;
/** How many learning-data files are already stored for offline use. */
export async function offlineStatus() {
  if (!('caches' in window)) return { have: 0, total: DATA_FILES.length, supported: false };
  const c = await caches.open(DATA_CACHE);
  const have = (await Promise.all(DATA_FILES.map(f => c.match(dataUrl(f))))).filter(Boolean).length;
  return { have, total: DATA_FILES.length, supported: true };
}
/** Download every learning-data file into the offline cache (≈18 MB). */
export async function downloadAllData(onProgress: (done: number, total: number) => void) {
  const c = await caches.open(DATA_CACHE);
  let done = 0;
  const queue = [...DATA_FILES];
  const worker = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const res = await fetch(dataUrl(f), { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Không tải được ${f}`);
      await c.put(dataUrl(f), res);
      onProgress(++done, DATA_FILES.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  await requestPersist();
}
