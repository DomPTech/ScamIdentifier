// Request/reply stuff shared by the web worker and the mobile WebView transports

// complete(text, toolsJson, system) runs Needle 3; describe(imageUri) runs Mirage
export type CactusMethod = 'complete' | 'describe';

export interface CactusRequest {
  id: number;
  method: CactusMethod;
  args: string[];
}

export interface CactusReply {
  id: number;
  result?: string;
  error?: string;
}

interface Pending {
  resolve: (result: string) => void;
  reject: (error: Error) => void;
}

let nextId = 0;
const pending = new Map<number, Pending>();

// Sends a request and waits for the reply with the same id
export function request(send: (request: CactusRequest) => void, method: CactusMethod, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    send({ id, method, args });
  });
}

// Matches a reply to a waiting Promise and resolves the promise
export function settle(reply: CactusReply) {
  const waiting = pending.get(reply.id);
  pending.delete(reply.id);
  if (reply.error) waiting?.reject(new Error(reply.error));
  else waiting?.resolve(reply.result ?? '');
}

// Fails every waiting request like when the engine crashes
export function failAll(message: string) {
  for (const waiting of pending.values()) waiting.reject(new Error(message));
  pending.clear();
}
