# Mirage (Cactus WASM)

`mirage.js` reads text from images with `cactus.js`, `cactus.wasm` and `mirage.cact`.
Web runs it in `src/workers/mirageWorker.ts`; mobile runs `mirage.html` in a hidden WebView (`plugins/withMirageAssets.js` bundles this folder).

Engine and weights: https://huggingface.co/Cactus-Compute/mirage/tree/main
