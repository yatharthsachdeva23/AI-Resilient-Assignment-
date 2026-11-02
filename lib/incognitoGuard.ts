"use client";

import { detectIncognito } from "detectincognitojs";

/**
 * Multi-Vector Incognito / Private Browsing Detector
 * Evaluates Chromium storage quotas, FileSystem API behavior,
 * detect-incognito library, and browser-specific sandboxing.
 */
export async function isIncognitoMode(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  // Vector 1: detect-incognito library (Multi-browser detection engine)
  try {
    const result = await detectIncognito();
    if (result && result.isPrivate) {
      return true;
    }
  } catch (err) {
    // Proceed to browser heuristics
  }

  // Vector 2: Chromium Storage Quota Estimation (Chrome / Edge / Opera / Brave)
  // In Chromium private/incognito windows, Google strictly caps quota to <= 4.29 GB (4,294,967,296 bytes).
  try {
    if ("storage" in navigator && "estimate" in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      if (estimate && typeof estimate.quota === "number") {
        if (estimate.quota > 0 && estimate.quota <= 4_294_967_296) {
          return true;
        }
      }
    }
  } catch (e) {
    // Proceed to next vector
  }

  // Vector 2: Chromium webkitTemporaryStorage Query
  try {
    const tempStorage = (navigator as any).webkitTemporaryStorage;
    if (tempStorage && typeof tempStorage.queryUsageAndQuota === "function") {
      const quota = await new Promise<number>((resolve) => {
        tempStorage.queryUsageAndQuota(
          (_: number, q: number) => resolve(q),
          () => resolve(0)
        );
      });
      if (quota > 0 && quota <= 8_000_000_000) {
        return true;
      }
    }
  } catch (e) {
    // Proceed
  }

  // Vector 3: Chromium FileSystem API Restriction Check
  try {
    const fs = (window as any).webkitRequestFileSystem || (window as any).RequestFileSystem;
    if (fs) {
      const isFsPrivate = await new Promise<boolean>((resolve) => {
        fs(
          0,
          100,
          () => resolve(false),
          () => resolve(true)
        );
      });
      if (isFsPrivate) {
        return true;
      }
    }
  } catch (e) {
    // Proceed
  }

  // Vector 4: detect-incognito core multi-browser library
  try {
    const result = await detectIncognito();
    if (result && result.isPrivate) {
      return true;
    }
  } catch (err) {
    // Proceed
  }

  // Vector 5: Firefox Private Browsing check (IndexedDB error or serviceWorker restriction)
  if (/Firefox/i.test(navigator.userAgent)) {
    if (navigator.serviceWorker === undefined) {
      return true;
    }
    try {
      const isPrivateFirefox = await new Promise<boolean>((resolve) => {
        const db = window.indexedDB.open("dtu_private_check");
        db.onerror = () => resolve(true);
        db.onsuccess = () => {
          try {
            db.result.close();
            window.indexedDB.deleteDatabase("dtu_private_check");
          } catch {}
          resolve(false);
        };
      });
      if (isPrivateFirefox) return true;
    } catch {
      return true;
    }
  }

  // Vector 6: Safari Private Browsing check
  if (navigator.vendor && navigator.vendor.includes("Apple")) {
    try {
      (window as any).openDatabase(null, null, null, null);
    } catch {
      return true;
    }
  }

  return false;
}
