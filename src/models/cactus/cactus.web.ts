import { useEffect } from 'react';
import { failAll, request, settle, type CactusMethod, type CactusReply } from './requests';

// One long-lived Web Worker runs every Cactus model off the UI thread
let worker: Worker | null = null;

function getWorker(): Worker {
  if (!worker) {
    // Must be a classic worker: a "module" worker forbids the importScripts that Metro and the engine use
    worker = new Worker(new URL('../../workers/cactusWorker', import.meta.url));
    worker.onmessage = (e: MessageEvent<CactusReply>) => settle(e.data);

    // A crash fails every waiting request; the next call starts a fresh worker
    worker.onerror = (err) => {
      failAll(err.message);
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

export function callCactus(method: CactusMethod, ...args: string[]): Promise<string> {
  return request((message) => getWorker().postMessage(message), method, args);
}

// Starts the worker when the app opens so Needle loads in the background
export function CactusHost() {
  useEffect(() => {
    getWorker();
  }, []);
  return null;
}
