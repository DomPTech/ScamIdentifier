import { File } from 'expo-file-system';
import type { ComponentRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

// Mirage runs in a hidden WebView using the same WASM engine as web
interface PageReply {
  id?: number;
  ready?: boolean;
  text?: string;
  error?: string;
}

interface Pending {
  resolve: (text: string) => void;
  reject: (error: Error) => void;
}

let webView: ComponentRef<typeof WebView> | null = null;
let nextId = 0;
const pending = new Map<number, Pending>();

// Resolves once the page has loaded the engine scripts, and resets whenever the page reloads
let markReady: () => void;
let ready: Promise<void>;
function resetReady() {
  ready = new Promise((resolve) => (markReady = resolve));
}
resetReady();

export async function analyzeImage(imageUri: string): Promise<string> {
  const dataUri = `data:application/octet-stream;base64,${await new File(imageUri).base64()}`;
  await ready;

  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    webView?.injectJavaScript(`describe(${id}, ${JSON.stringify(dataUri)}); true;`);
  });
}

function onMessage(e: WebViewMessageEvent) {
  const reply: PageReply = JSON.parse(e.nativeEvent.data);
  if (reply.ready) return markReady();

  const request = pending.get(reply.id!);
  pending.delete(reply.id!);
  if (reply.error) request?.reject(new Error(reply.error));
  else request?.resolve(reply.text ?? '');
}

// The WebView's renderer can be killed like if you run out out of memory so we fail waiting requests and reload
function onRenderProcessGone() {
  for (const request of pending.values()) request.reject(new Error('Mirage stopped unexpectedly'));
  pending.clear();
  resetReady();
  webView?.reload();
}

// this is mounted next to the app root
export function MirageHost() {
  return (
    <WebView
      ref={(ref) => {
        webView = ref;
      }}
      source={{ uri: 'file:///android_asset/cactus/mirage.html' }}
      originWhitelist={['*']}
      allowFileAccess
      allowFileAccessFromFileURLs
      allowUniversalAccessFromFileURLs
      onMessage={onMessage}
      onRenderProcessGone={onRenderProcessGone}
      style={styles.hidden}
      containerStyle={styles.hidden}
    />
  );
}

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
