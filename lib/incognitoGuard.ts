"use client";

import { detectIncognito } from "detect-incognito";

export async function isIncognitoMode(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  // 1. Primary check via Chromium Storage Quota (Most reliable for Chrome / Edge)
  // In Chromium desktop incognito, Google strictly caps quota to <= 4.29 GB (4,294,967,296 bytes)
  // In normal mode on any laptop, free disk space quota is > 15 GB (15,000,000,000+ bytes)
  if ("storage" in navigator && "estimate" in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate();
      if (estimate.quota && estimate.quota > 0 && estimate.quota <= 5_000_000_000) {
        return true;
      }
    } catch (e) {
      // Continue to next check
    }
  }

  // 2. webkitTemporaryStorage Quota Check for Chromium
  try {
    const webkitQuota = await new Promise<number>((resolve) => {
      const tempStorage = (navigator as any).webkitTemporaryStorage;
      if (tempStorage && typeof tempStorage.queryUsageAndQuota === "function") {
        tempStorage.queryUsageAndQuota(
          (_: number, quota: number) => resolve(quota),
          () => resolve(0)
        );
      } else {
        resolve(0);
      }
    });
    if (webkitQuota > 0 && webkitQuota <= 5_000_000_000) {
      return true;
    }
  } catch (e) {
    // Continue
  }

  // 3. detect-incognito library multi-browser check
  try {
    const result = await detectIncognito();
    if (result && result.isPrivate) {
      return true;
    }
  } catch (err) {
    // Continue
  }

  // 4. Firefox Private Browsing check (IndexedDB error or serviceWorker restriction)
  if (/Firefox/i.test(navigator.userAgent)) {
    if (navigator.serviceWorker === undefined) {
      return true;
    }
    try {
      const isPrivateFirefox = await new Promise<boolean>((resolve) => {
        const db = window.indexedDB.open("dtu_private_test");
        db.onerror = () => resolve(true);
        db.onsuccess = () => {
          try {
            db.result.close();
            window.indexedDB.deleteDatabase("dtu_private_test");
          } catch {}
          resolve(false);
        };
      });
      if (isPrivateFirefox) return true;
    } catch {
      return true;
    }
  }

  // 5. Safari Private Browsing check
  if (navigator.vendor && navigator.vendor.includes("Apple")) {
    try {
      (window as any).openDatabase(null, null, null, null);
    } catch {
      return true;
    }
  }

  return false;
}
