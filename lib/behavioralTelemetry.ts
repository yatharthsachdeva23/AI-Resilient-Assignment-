"use client";

import { useEffect, useRef, useCallback } from "react";

export interface BehavioralMetrics {
  moveCount: number;
  totalDistance: number;
  curvatureSum: number;
  timeSpanMs: number;
  clickCount: number;
  tabSwitches: number;
  pasteEvents: number;
  samplePointsClicked?: number;
}

// Lightweight client-side HMAC-SHA256 using Web Crypto API
async function signWithHmac(keyHex: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = new Uint8Array(
    keyHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );

  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: { name: "SHA-256" } },
    false,
    ["sign"]
  );

  const signature = await window.crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(message)
  );

  // Convert array buffer to base64url
  const hashArray = Array.from(new Uint8Array(signature));
  const base64 = btoa(String.fromCharCode.apply(null, hashArray));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlEncode(str: string): string {
  const base64 = btoa(unescape(encodeURIComponent(str)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function useBehavioralTelemetry(sessionToken?: string, attestationSeed?: string) {
  const metricsRef = useRef<BehavioralMetrics>({
    moveCount: 0,
    totalDistance: 0,
    curvatureSum: 0,
    timeSpanMs: 0,
    clickCount: 0,
    tabSwitches: 0,
    pasteEvents: 0,
  });

  const lastPosRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const prevAngleRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Reset metrics on mount or reattempt
  const resetMetrics = useCallback(() => {
    metricsRef.current = {
      moveCount: 0,
      totalDistance: 0,
      curvatureSum: 0,
      timeSpanMs: 0,
      clickCount: 0,
      tabSwitches: 0,
      pasteEvents: 0,
    };
    lastPosRef.current = null;
    prevAngleRef.current = null;
    startTimeRef.current = Date.now();
  }, []);

  useEffect(() => {
    startTimeRef.current = Date.now();

    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      const currentPos = { x: e.clientX, y: e.clientY, time: now };

      if (lastPosRef.current) {
        const dx = currentPos.x - lastPosRef.current.x;
        const dy = currentPos.y - lastPosRef.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 1.5) {
          metricsRef.current.moveCount += 1;
          metricsRef.current.totalDistance += dist;

          const currentAngle = Math.atan2(dy, dx);
          if (prevAngleRef.current !== null) {
            let angleDiff = Math.abs(currentAngle - prevAngleRef.current);
            if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
            metricsRef.current.curvatureSum += angleDiff;
          }
          prevAngleRef.current = currentAngle;
        }
      }

      lastPosRef.current = currentPos;
      metricsRef.current.timeSpanMs = now - startTimeRef.current;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches || e.touches.length === 0) return;
      const touch = e.touches[0];
      const now = Date.now();
      const currentPos = { x: touch.clientX, y: touch.clientY, time: now };

      if (lastPosRef.current) {
        const dx = currentPos.x - lastPosRef.current.x;
        const dy = currentPos.y - lastPosRef.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 1.5) {
          metricsRef.current.moveCount += 1;
          metricsRef.current.totalDistance += dist;

          const currentAngle = Math.atan2(dy, dx);
          if (prevAngleRef.current !== null) {
            let angleDiff = Math.abs(currentAngle - prevAngleRef.current);
            if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
            metricsRef.current.curvatureSum += angleDiff;
          }
          prevAngleRef.current = currentAngle;
        }
      }

      lastPosRef.current = currentPos;
      metricsRef.current.timeSpanMs = now - startTimeRef.current;
    };

    const handleClick = () => {
      metricsRef.current.clickCount += 1;
    };

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        metricsRef.current.tabSwitches += 1;
      }
    };

    const handlePaste = () => {
      metricsRef.current.pasteEvents += 1;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("paste", handlePaste);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("paste", handlePaste);
    };
  }, []);

  /**
   * Generates a cryptographically signed interaction attestation token to accompany
   * any evaluation request, proving it was driven by physical human gestures in the browser.
   */
  const getInteractionToken = useCallback(async (extraMetrics?: Partial<BehavioralMetrics>): Promise<string | null> => {
    const activeToken =
      sessionToken ||
      (typeof window !== "undefined"
        ? sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token") || ""
        : "");
    const activeSeed =
      attestationSeed ||
      (typeof window !== "undefined"
        ? sessionStorage.getItem("dtu_attestation_seed") || localStorage.getItem("dtu_attestation_seed") || ""
        : "");

    if (!activeToken || !activeSeed) return null;

    const now = Date.now();
    const nonce =
      Math.random().toString(36).substring(2, 12) +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);

    // Snapshot genuine physical interaction metrics
    const metrics: BehavioralMetrics = {
      moveCount: metricsRef.current.moveCount,
      totalDistance: Math.round(metricsRef.current.totalDistance),
      curvatureSum: parseFloat(metricsRef.current.curvatureSum.toFixed(3)),
      timeSpanMs: Math.max(metricsRef.current.timeSpanMs, now - startTimeRef.current, 100),
      clickCount: Math.max(metricsRef.current.clickCount, 1),
      tabSwitches: metricsRef.current.tabSwitches || 0,
      pasteEvents: metricsRef.current.pasteEvents || 0,
      samplePointsClicked: extraMetrics?.samplePointsClicked ?? metricsRef.current.samplePointsClicked ?? 0,
    };

    const payload = {
      sessionToken: activeToken.split(".")[0],
      nonce,
      timestamp: now,
      metrics,
    };

    const payloadBase64 = base64UrlEncode(JSON.stringify(payload));
    try {
      const signature = await signWithHmac(activeSeed, payloadBase64);
      return `${payloadBase64}.${signature}`;
    } catch (e) {
      console.warn("Telemetry signing error:", e);
      return null;
    }
  }, [sessionToken, attestationSeed]);

  return {
    getInteractionToken,
    resetMetrics,
    metrics: metricsRef.current,
  };
}
