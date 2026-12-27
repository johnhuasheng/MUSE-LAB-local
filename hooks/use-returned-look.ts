'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type ReturnedLook = { url: string; styleId: string; title: string; fileName: string; planId: string };
type ReturnedLookInput = Omit<ReturnedLook, 'url'> & { blob: Blob };

/** Owns only the accepted result image. Drafts, checks and staged imports stay
 * in ChatGPTMakeupStudio until the user confirms them. */
export function useReturnedLook() {
  const [result, setResult] = useState<ReturnedLook | null>(null);
  const ownedUrls = useRef(new Set<string>());
  const clear = useCallback(() => setResult(null), []);
  const accept = useCallback(({ blob, ...details }: ReturnedLookInput) => {
    const url = URL.createObjectURL(blob);
    ownedUrls.current.add(url);
    setResult({ ...details, url });
  }, []);
  useEffect(() => {
    for (const url of ownedUrls.current) {
      if (url !== result?.url) { URL.revokeObjectURL(url); ownedUrls.current.delete(url); }
    }
  }, [result]);
  useEffect(() => () => {
    for (const url of ownedUrls.current) URL.revokeObjectURL(url);
    ownedUrls.current.clear();
  }, []);
  return { result, clear, accept };
}
