/*
  One Cactus engine for every model that is used by the web worker and the mobile WebView
*/

(() => {
  // These bytes reserved for the engine's reply text
  const OUTPUT_SIZE = 65536;
  // Promises for the engine and each weights file
  const modelCache = {};
  // the system prompt and tools Needle was last set up with
  let lastNeedleSetup = null;

  // Use XHR to read the file:// URLs the mobile WebView uses
  function fetchBytes(url) {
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

  // Caches a promise per key but forgets it on failure so the next call retries
  function getOrCache(cache, key, factory) {
    cache[key] ??= factory().catch((error) => {
      delete cache[key];
      throw error;
    });
    return cache[key];
  }

  // Passes a status through or throws the engine's error message if it's negative
  function checkStatus(module, status) {
    if (status < 0) throw new Error(module.UTF8ToString(module._cactus_last_error()) || 'Cactus error');
    return status;
  }

  // Returns the engine with this weights file (the model itself) loaded, loading it on first use
  function loadModel(base, file) {
    return getOrCache(modelCache, file, async () => {
      // wasmBinary hands the engine the downloaded bytes; locateFile says where to find its other files
      const module = await getOrCache(modelCache, 'engine', async () =>
        createCactus({ wasmBinary: await fetchBytes(`${base}cactus.wasm`), locateFile: (path) => base + path }),
      );

      const weights = new Uint8Array(await fetchBytes(base + file));
      const ptr = module._malloc(weights.length);
      module.HEAPU8.set(weights, ptr);
      try {
        // The length is a 64-bit C integer, which JavaScript receives as a BigInt. Returns 0 on success.
        if (module._cactus_load(ptr, BigInt(weights.length)) !== 0) checkStatus(module, -1);
      } finally {
        // The engine keeps its own copy, so free ours instead of holding tens of MB twice
        module._free(ptr);
      }
      return module;
    });
  }

  /*
    Calls a C function whose last two parameters are (output buffer, its size) and returns the text
    it wrote. argTypes/args describe its other parameters: 'string' for text, 'number' for numbers
    and pointers. For 'string' arguments, ccall copies the text into WASM memory and frees it afterwards.
  */
  function callWithBuffer(module, name, argTypes, args) {
    const out = module._malloc(OUTPUT_SIZE);
    try {
      checkStatus(module, module.ccall(name, 'number', [...argTypes, 'number', 'number'], [...args, out, OUTPUT_SIZE]));
      return module.UTF8ToString(out); // copies the C string out as a JavaScript string
    } finally {
      module._free(out);
    }
  }

  // Needle 3: resolves to the engine's JSON reply (function_calls, confidence, ...) for one request
  async function complete(base, text, toolsJson, system) {
    const module = await loadModel(base, 'needle3.cact');

    // We only re-setup the tools it when they change
    // Arguments: system prompt, tools JSON, tool index path (0 = null pointer meaning its unused)
    if (lastNeedleSetup !== system + toolsJson) {
      checkStatus(module, module.ccall('cactus_init', 'number', ['string', 'string', 'number'], [system, toolsJson, 0]));
      lastNeedleSetup = system + toolsJson;
    }

    // Reset the module after each request
    module._cactus_reset();

    // Arguments: text, audio pointer, audio sample count, max number of tokens to generate
    return callWithBuffer(module, 'cactus_complete', ['string', 'number', 'number', 'number'], [text, 0, 0, 256]);
  }

  // Decodes an image into raw RGB bytes (3 per pixel, row by row, no header)
  async function decodeImageToRgb(imageUri) {
    const bitmap = await createImageBitmap(new Blob([await fetchBytes(imageUri)]));
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const rgba = ctx.getImageData(0, 0, width, height).data; // 4 bytes per pixel: red, green, blue, alpha

    // Drop the alpha part
    // pixel i starts at byte i * 4 in rgba and i * 3 in rgb
    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0; i < width * height; i++) {
      rgb[i * 3] = rgba[i * 4];
      rgb[i * 3 + 1] = rgba[i * 4 + 1];
      rgb[i * 3 + 2] = rgba[i * 4 + 2];
    }
    return { rgb, width, height };
  }

  // Parse the Mirage replies with JSON that might have a code fence
  // keep the text it read or its reasoning else the raw reply
  function parseMirageResponse(raw) {
    try {
      const parsed = JSON.parse(raw.replace(/```(?:json)?/gi, '').trim());
      const lines = (parsed.text ?? []).map((line) => line.string).filter(Boolean);
      return lines.length ? lines.join('\n') : (parsed.reasoning ?? '');
    } catch {
      return raw;
    }
  }

  // Mirage: resolves to the text read from an image
  async function describe(base, imageUri) {
    const module = await loadModel(base, 'mirage.cact');
    const { rgb, width, height } = await decodeImageToRgb(imageUri);
    const options = JSON.stringify({ sections: ['text', 'reasoning'], fields: ['bbox', 'score'] });

    // Copy the binary image into WASM memory
    const rgbPtr = module._malloc(rgb.length);
    try {
      module.HEAPU8.set(rgb, rgbPtr);

      // Arguments: image pointer, width, height, options JSON, language, keywords
      const raw = callWithBuffer(
        module,
        'cactus_describe',
        ['number', 'number', 'number', 'string', 'number', 'number'],
        [rgbPtr, width, height, options, 0, 0],
      );
      return parseMirageResponse(raw).trim();
    } finally {
      module._free(rgbPtr);
    }
  }

  // Loads Needle when the app opens so the first request doesn't wait on the download
  async function preload(base) {
    await loadModel(base, 'needle3.cact');
    return ''; // the worker and WebView reply with strings
  }

  self.Cactus = { complete, describe, preload };
})();
