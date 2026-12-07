// Web Worker that runs the shared Cactus engine off the UI thread
import type { CactusMethod, CactusReply, CactusRequest } from '../models/cactus/requests';

declare function importScripts(...urls: string[]): void;
declare const Cactus: Record<CactusMethod | 'preload', (assetBase: string, ...args: string[]) => Promise<string>>;

// Production serves public assets under the app's baseUrl; the dev server serves them from the root
const ASSET_BASE = `${process.env.NODE_ENV === 'production' ? (process.env.EXPO_BASE_URL ?? '') : ''}/cactus/`;

importScripts(`${ASSET_BASE}cactus.js`, `${ASSET_BASE}runtime.js`);
Cactus.preload(ASSET_BASE).catch(() => {});

self.addEventListener('message', async (e: MessageEvent<CactusRequest>) => {
  const { id, method, args } = e.data;
  const reply = (message: CactusReply) => (self as unknown as Worker).postMessage(message);

  try {
    reply({ id, result: await Cactus[method](ASSET_BASE, ...args) });
  } catch (err) {
    reply({ id, error: String(err) });
  }
});
