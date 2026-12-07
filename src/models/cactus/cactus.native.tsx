import type { ComponentRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { failAll, request, settle, type CactusMethod, type CactusReply } from './requests';

// Cactus models run in one hidden WebView using the same WASM engine as web
let webView: ComponentRef<typeof WebView> | null = null;

// Resolves once the page has loaded the engine scripts and resets whenever the page reloads
let markReady: () => void;
let ready: Promise<void>;
function resetReady() {
  ready = new Promise((resolve) => (markReady = resolve));
}
resetReady();

// Tell the Cactus model to do the tool call or read an image through javascript
export async function callCactus(method: CactusMethod, ...args: string[]): Promise<string> {
  await ready;
  return request(
    ({ id }) => webView?.injectJavaScript(`call(${id}, ${JSON.stringify(method)}, ${JSON.stringify(args)}); true;`),
    method,
    args,
  );
}

function onMessage(e: WebViewMessageEvent) {
  const reply: CactusReply & { ready?: boolean } = JSON.parse(e.nativeEvent.data);
  if (reply.ready) markReady();
  else settle(reply);
}

function onRenderProcessGone() {
  failAll('Cactus stopped unexpectedly');
  resetReady();
  webView?.reload();
}

// Android reads the cactus folder from the app's assets and iOS reads from the app bundle 
const PAGE = Platform.OS === 'android' ? 'file:///android_asset/cactus/runtime.html' : 'cactus/runtime.html';

// This is mounted next to the app root
export function CactusHost() {
  return (
    <WebView
      ref={(ref) => {
        webView = ref;
      }}
      source={{ uri: PAGE }}
      originWhitelist={['*']}
      // iOS only lets the page read files inside this folder
      allowingReadAccessToURL="cactus"
      allowFileAccess
      allowFileAccessFromFileURLs
      allowUniversalAccessFromFileURLs
      onMessage={onMessage}
      onRenderProcessGone={onRenderProcessGone}
      onContentProcessDidTerminate={onRenderProcessGone}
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
