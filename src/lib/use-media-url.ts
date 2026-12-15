"use client";

import { useEffect, useState } from "react";
import { getMediaBlob, isIndexedDbRef } from "@/lib/media-store";

export function useMediaUrl(src?: string): string | null {
  const isIdb = isIndexedDbRef(src);
  const [resolvedIdb, setResolvedIdb] = useState<{
    key: string;
    url: string | null;
  }>({ key: "", url: null });

  useEffect(() => {
    if (!src || !isIdb) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    getMediaBlob(src)
      .then((blob) => {
        if (cancelled) return;
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setResolvedIdb({ key: src, url: objectUrl });
        } else {
          setResolvedIdb({ key: src, url: null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedIdb({ key: src, url: null });
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, isIdb]);

  if (!src) return null;
  if (!isIdb) return src;
  return resolvedIdb.key === src ? resolvedIdb.url : null;
}
