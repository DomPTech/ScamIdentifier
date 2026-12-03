// One long-lived Web Worker runs inference off the UI thread; request ids match replies to promises
interface WorkerReply {
  id: number;
  text?: string;
  error?: string;
}

interface Pending {
  resolve: (text: string) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
let nextId = 0;
// Requests sent to the worker that are still waiting for a reply
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (!worker) {
    // Must be a classic worker: a "module" worker forbids the importScripts that Metro and the engine use
    worker = new Worker(new URL('../workers/mirageWorker', import.meta.url));

    worker.onmessage = (e: MessageEvent<WorkerReply>) => {
      const request = pending.get(e.data.id);
      pending.delete(e.data.id);
      if (e.data.error) request?.reject(new Error(e.data.error));
      else request?.resolve(e.data.text ?? '');
    };

    // A crash fails every waiting request; the next call starts a fresh worker
    worker.onerror = (err) => {
      for (const request of pending.values()) request.reject(new Error(err.message));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

export function analyzeImage(imageUri: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, imageUri });
  });
}

// Web doesn't need the host
export function MirageHost() {
  return null;
}
