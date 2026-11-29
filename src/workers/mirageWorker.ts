// Web Worker that reads text out of an image using the Cactus Mirage vision model

// The subset of the Emscripten module that we call
interface CactusWasmModule {
  _cactus_load: (cactPtr: number, size: bigint) => number;
  _cactus_last_error: () => number;
  _cactus_init: (systemPrompt: number, toolsJson: number, toolIndexPath: number) => number;
  _cactus_describe: (
    rgbPtr: number,
    width: number,
    height: number,
    optionsPtr: number,
    langPtr: number,
    keywordsPtr: number,
    outPtr: number,
    outCapacity: number,
  ) => number;
  _malloc: (bytes: number) => number;
  _free: (ptr: number) => void;
  HEAPU8: Uint8Array;
  UTF8ToString: (ptr: number) => string;
}

// Provided by the worker runtime / by cactus.js once it is imported
declare function importScripts(...urls: string[]): void;
declare function createCactus(options?: Record<string, unknown>): Promise<CactusWasmModule>;

// The part of Mirage's JSON output that we use
interface MirageDescription {
  text?: { string?: string }[];
  reasoning?: string;
}

// Cached promises so the engine and weights load once, even for concurrent requests
let wasmModulePromise: Promise<CactusWasmModule> | null = null;
let weightsPromise: Promise<void> | null = null;

// Production serves public assets under the app's baseUrl; the dev server serves them from the root
const ASSET_BASE =
  process.env.NODE_ENV === 'production' ? (process.env.EXPO_BASE_URL ?? '') : '';
const cactusAsset = (file: string) => `${ASSET_BASE}/cactus/${file}`;

// Reads the engine's last error message (a C string pointer, or 0 if none)
function cactusError(module: CactusWasmModule, fallback: string): string {
  const errPtr = module._cactus_last_error();
  return errPtr ? module.UTF8ToString(errPtr) : fallback;
}

// Copies a JS string into WASM memory as a null-terminated C string; caller must _free it
function writeCString(module: CactusWasmModule, value: string): number {
  const bytes = new TextEncoder().encode(value);
  const ptr = module._malloc(bytes.length + 1);
  module.HEAPU8.set(bytes, ptr);
  module.HEAPU8[ptr + bytes.length] = 0;
  return ptr;
}

async function fetchBuffer(url: string, what: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${what}: ${res.status}`);
  return res.arrayBuffer();
}

function getWasmModule(): Promise<CactusWasmModule> {
  wasmModulePromise ??= (async () => {
    // cactus.js guesses the wasm path wrongly from the worker's location, so pass the binary in ourselves
    const wasmBinary = await fetchBuffer(cactusAsset('cactus.wasm'), 'Cactus WASM');
    importScripts(cactusAsset('cactus.js'));
    return createCactus({ wasmBinary, locateFile: (path: string) => cactusAsset(path) });
  })();
  return wasmModulePromise;
}

// Copies the model file into WASM memory and hands it to the engine
function loadModelWeights(module: CactusWasmModule): Promise<void> {
  weightsPromise ??= (async () => {
    const weights = new Uint8Array(await fetchBuffer(cactusAsset('mirage.cact'), 'Mirage weights'));

    const ptr = module._malloc(weights.length);
    module.HEAPU8.set(weights, ptr);
    const status = module._cactus_load(ptr, BigInt(weights.length));
    module._free(ptr);

    if (status !== 0) {
      throw new Error(`Failed to load Mirage weights into WASM: ${cactusError(module, 'Unknown error')}`);
    }
  })();
  return weightsPromise;
}

// Decodes an image into raw RGB bytes (the format cactus_describe expects)
async function readRgb(imageUri: string): Promise<{ rgb: Uint8Array; width: number; height: number }> {
  const blob = await (await fetch(imageUri)).blob();
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;

  const ctx = new OffscreenCanvas(width, height).getContext('2d');
  if (!ctx) throw new Error('Could not create offscreen canvas 2D context');
  ctx.drawImage(bitmap, 0, 0);
  const rgba = ctx.getImageData(0, 0, width, height).data;

  // Convert RGBA to RGB expected by cactus_describe
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    rgb[i * 3] = rgba[i * 4];
    rgb[i * 3 + 1] = rgba[i * 4 + 1];
    rgb[i * 3 + 2] = rgba[i * 4 + 2];
  }
  return { rgb, width, height };
}

// Mirage returns a JSON document, we keep the text it read, falling back to its reasoning then raw output
function extractText(raw: string): string {
  try {
    const parsed = JSON.parse(raw.replace(/```(?:json)?/gi, '').trim()) as MirageDescription;
    const lines = (parsed.text ?? []).map((line) => line.string).filter(Boolean);
    return lines.length ? lines.join('\n') : (parsed.reasoning ?? '');
  } catch {
    return raw;
  }
}

// Runs the model on one image and returns the text it found
async function describeImage(imageUri: string): Promise<string> {
  const module = await getWasmModule();
  await loadModelWeights(module);

  const { rgb, width, height } = await readRgb(imageUri);
  // Output buffer the engine writes its JSON answer into
  const outCapacity = 65536;
  const rgbPtr = module._malloc(rgb.length);
  const outPtr = module._malloc(outCapacity);
  const optionsPtr = writeCString(
    module,
    JSON.stringify({ sections: ['text', 'reasoning'], fields: ['bbox', 'score'] }),
  );

  // Free everything we allocated, even if inference throws
  try {
    module.HEAPU8.set(rgb, rgbPtr);
    // cactus_describe returns the number of tokens generated (>0) on success.
    const status = module._cactus_describe(rgbPtr, width, height, optionsPtr, 0, 0, outPtr, outCapacity);
    const raw = module.UTF8ToString(outPtr);

    if (status < 0 || !raw) {
      throw new Error(`Mirage inference failed: ${cactusError(module, 'Inference error')}`);
    }
    return extractText(raw);
  } finally {
    module._free(rgbPtr);
    module._free(optionsPtr);
    module._free(outPtr);
  }
}

// Each message is one request; the id lets the main thread match the reply to it
self.addEventListener('message', async (e: MessageEvent<{ id: number; imageUri: string }>) => {
  const { id, imageUri } = e.data;
  const reply = (message: { id: number; text?: string; error?: string }) =>
    (self as unknown as Worker).postMessage(message);

  try {
    reply({ id, text: await describeImage(imageUri) });
  } catch (err) {
    reply({ id, error: String(err) });
  }
});
