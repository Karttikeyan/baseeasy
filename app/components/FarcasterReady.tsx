'use client';
import { useEffect } from 'react';

export default function FarcasterReady() {
  useEffect(() => {
    const init = async () => {
      try {
        const { sdk } = await import('@farcaster/miniapp-sdk');
        await sdk.actions.ready();
      } catch (e) {
        // Not in Farcaster context, ignore
      }
    };
    init();
  }, []);

  return null;
}
