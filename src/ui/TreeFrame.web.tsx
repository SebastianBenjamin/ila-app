import { Asset } from 'expo-asset';
import React, { useEffect, useRef } from 'react';
import type { FrameProps } from './TreeFrame';
export function TreeFrame({ message, onMessage }: FrameProps) {
  const ref = useRef<HTMLIFrameElement>(null),
    ready = useRef(false),
    text = JSON.stringify(message),
    now = useRef(text);
  now.current = text;
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const m = JSON.parse(e.data);
      if (m.ready) {
        ready.current = true;
        ref.current?.contentWindow?.postMessage(now.current, '*');
      }
      onMessage(m);
    };
    addEventListener('message', f);
    return () => removeEventListener('message', f);
  }, []);
  useEffect(() => {
    if (ready.current) ref.current?.contentWindow?.postMessage(text, '*');
  }, [text]);
  return (
    <iframe
      ref={ref}
      title="Tree"
      src={Asset.fromModule(require('../../assets/tree.html')).uri}
      style={{ border: 0, width: '100%', height: '100%' }}
    />
  );
}
