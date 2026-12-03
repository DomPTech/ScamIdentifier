// Shared Mirage engine, used by the web worker and the mobile WebView (mirage.html)
// Exposes self.Mirage.describe(imageUri, assetBase); cactus.js must be loaded first
(() => {
  let modulePromise = null;

  // XHR rather than fetch so file:// URLs work in the mobile WebView
  function load(url) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url);
      xhr.responseType = 'arraybuffer';
      // file:// responses report status 0 on success
      xhr.onload = () =>
        xhr.response && (xhr.status === 0 || xhr.status < 300)
          ? resolve(xhr.response)
          : reject(new Error(`Failed to load ${url}: ${xhr.status}`));
      xhr.onerror = () => reject(new Error(`Failed to load ${url}`));
      xhr.send();
    });
  }

  function lastError(module, fallback) {
    const ptr = module._cactus_last_error();
    return ptr ? module.UTF8ToString(ptr) : fallback;
  }

  // Copies a string into WASM memory as a null-terminated C string; caller must _free it
  function writeCString(module, value) {
    const bytes = new TextEncoder().encode(value);
    const ptr = module._malloc(bytes.length + 1);
    module.HEAPU8.set(bytes, ptr);
    module.HEAPU8[ptr + bytes.length] = 0;
    return ptr;
  }

  // Loads the WASM engine and model weights once
  function getModule(base) {
    modulePromise ??= (async () => {
      const wasmBinary = await load(`${base}cactus.wasm`);
      const module = await createCactus({ wasmBinary, locateFile: (path) => base + path });

      const weights = new Uint8Array(await load(`${base}mirage.cact`));
      const ptr = module._malloc(weights.length);
      module.HEAPU8.set(weights, ptr);
      const status = module._cactus_load(ptr, BigInt(weights.length));
      module._free(ptr);

      if (status !== 0) throw new Error(`Failed to load Mirage weights: ${lastError(module, 'Unknown error')}`);
      return module;
    })().catch((e) => {
      modulePromise = null;
      throw e;
    });
    return modulePromise;
  }

  // Decodes an image into raw RGB bytes, the format cactus_describe expects
  async function readRgb(imageUri) {
    const bitmap = await createImageBitmap(new Blob([await load(imageUri)]));
    const { width, height } = bitmap;

    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const rgba = ctx.getImageData(0, 0, width, height).data;

    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0; i < width * height; i++) {
      rgb[i * 3] = rgba[i * 4];
      rgb[i * 3 + 1] = rgba[i * 4 + 1];
      rgb[i * 3 + 2] = rgba[i * 4 + 2];
    }
    return { rgb, width, height };
  }

  // Mirage returns a JSON document; keep the text it read, falling back to its reasoning, then the raw output
  function extractText(raw) {
    try {
      const parsed = JSON.parse(raw.replace(/```(?:json)?/gi, '').trim());
      const lines = (parsed.text ?? []).map((line) => line.string).filter(Boolean);
      return lines.length ? lines.join('\n') : (parsed.reasoning ?? '');
    } catch {
      return raw;
    }
  }

  async function describe(imageUri, base) {
    const module = await getModule(base);
    const { rgb, width, height } = await readRgb(imageUri);

    const outCapacity = 65536;
    const rgbPtr = module._malloc(rgb.length);
    const outPtr = module._malloc(outCapacity);
    const optionsPtr = writeCString(module, JSON.stringify({ sections: ['text', 'reasoning'], fields: ['bbox', 'score'] }));

    // Free everything we allocated, even if inference throws
    try {
      module.HEAPU8.set(rgb, rgbPtr);
      // cactus_describe returns the number of tokens generated (>0) on success
      const status = module._cactus_describe(rgbPtr, width, height, optionsPtr, 0, 0, outPtr, outCapacity);
      const raw = module.UTF8ToString(outPtr);
      if (status < 0 || !raw) throw new Error(`Mirage inference failed: ${lastError(module, 'Inference error')}`);
      return extractText(raw).trim();
    } finally {
      module._free(rgbPtr);
      module._free(optionsPtr);
      module._free(outPtr);
    }
  }

  self.Mirage = { describe };
})();
