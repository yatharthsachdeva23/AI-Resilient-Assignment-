"use client";

import { detectIncognito } from "detect-incognito";

export async function isIncognitoMode(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  // 1. Primary multi-browser check via detect-incognito
  try {
    const result = await detectIncognito();
    if (result && result.isPrivate) {
      return true;
    }
  } catch (err) {
    // Fall through to additional heuristics
  }

  // 2. Fallback check for Chromium storage quota limit in Incognito
  if ("storage" in navigator && "estimate" in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate();
      if (estimate.quota && estimate.quota < 4000000000) {
        return true;
      }
    } catch {
      // Ignore
    }
  }

  // 3. Fallback for Firefox private browsing (IndexedDB error)
  if (/Firefox/i.test(navigator.userAgent) && typeof window.indexedDB !== "undefined") {
    try {
      const isPrivateFirefox = await new Promise<boolean>((resolve) => {
        const db = window.indexedDB.open("dtu_inco_test");
        db.onerror = () => resolve(true);
        db.onsuccess = () => {
          try {
            db.result.close();
            window.indexedDB.deleteDatabase("dtu_inco_test");
          } catch {}
          resolve(false);
        };
      });
      if (isPrivateFirefox) return true;
    } catch {
      return true;
    }
  }

  return false;
}
