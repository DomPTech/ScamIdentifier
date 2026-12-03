// Web Worker that runs the shared Mirage engine off the UI thread

declare function importScripts(...urls: string[]): void;
declare const Mirage: { describe: (imageUri: string, assetBase: string) => Promise<string> };

// Production serves public assets under the app's baseUrl; the dev server serves them from the root
const ASSET_BASE = `${process.env.NODE_ENV === 'production' ? (process.env.EXPO_BASE_URL ?? '') : ''}/cactus/`;

importScripts(`${ASSET_BASE}cactus.js`, `${ASSET_BASE}mirage.js`);

self.addEventListener('message', async (e: MessageEvent<{ id: number; imageUri: string }>) => {
  const { id, imageUri } = e.data;
  const reply = (message: { id: number; text?: string; error?: string }) =>
    (self as unknown as Worker).postMessage(message);

  try {
    reply({ id, text: await Mirage.describe(imageUri, ASSET_BASE) });
  } catch (err) {
    reply({ id, error: String(err) });
  }
});
