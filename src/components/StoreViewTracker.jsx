"use client";

import { useEffect } from "react";

export default function StoreViewTracker({ path = "/store" }) {
  useEffect(() => {
    try {
      const storageKey = "iamnamang_store_vid";
      let visitorId = localStorage.getItem(storageKey);
      if (!visitorId) {
        visitorId = "v_" + Math.random().toString(36).slice(2, 12);
        localStorage.setItem(storageKey, visitorId);
      }

      // Deduplicate strict-mode double-mounts within the same 3-second load window
      const dedupeKey = `tracked_${path}`;
      const lastTracked = Number(sessionStorage.getItem(dedupeKey) || 0);
      const now = Date.now();
      if (now - lastTracked < 3000) return;
      sessionStorage.setItem(dedupeKey, String(now));

      fetch("/api/store/track-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId,
          path,
          referrer: document.referrer || "",
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Never block store rendering if storage/network fails
    }
  }, [path]);

  return null;
}
