import { useAssets } from 'expo-asset';
import React, { useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';
export type FrameProps = { message: object; onMessage: (m: { ready?: boolean; tell?: string; green?: number; failed?: boolean }) => void };
export function TreeFrame({ message, onMessage }: FrameProps) {
  const [assets] = useAssets([require('../../assets/tree.html')]),
    ref = useRef<WebView<object>>(null),
    ready = useRef(false),
    text = JSON.stringify(message)
      .replace(/</g, '\\u003c')
      .replace(/[\u2028\u2029]/g, ' ');
  const send = (t: string) => ref.current?.injectJavaScript(`window.tree&&window.tree(${t});true;`);
  useEffect(() => {
    if (ready.current) send(text);
  }, [text]);
  const uri = assets?.[0].localUri;
  if (!uri) return null;
  return (
    <WebView<object>
      ref={ref}
      source={{ uri }}
      originWhitelist={['*']}
      allowFileAccess
      style={{ flex: 1, backgroundColor: 'transparent' }}
      scrollEnabled={false}
      overScrollMode="never"
      textZoom={100}
      onMessage={e => {
        const m = JSON.parse(e.nativeEvent.data);
        if (m.ready) {
          ready.current = true;
          send(text);
        }
        onMessage(m);
      }}
      onRenderProcessGone={() => onMessage({ failed: true })}
    />
  );
}
