"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Maximize2, ShieldCheck } from "lucide-react";

interface FocusMonitorProps {
  rollNumber: string;
  onStrikeRecorded?: (strikes: number) => void;
}

export default function FocusMonitor({ rollNumber, onStrikeRecorded }: FocusMonitorProps) {
  const [strikes, setStrikes] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }

    async function handleVisibilityChange() {
      if (document.hidden) {
        // Tab was switched or window minimized
        recordViolation("Tab switched or minimized");
      }
    }

    function handleBlur() {
      // Focus lost to external application or split-screen window
      recordViolation("Focus lost to background window");
    }

    async function recordViolation(reason: string) {
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rollNumber,
            action: "log_strike",
            payload: { reason },
          }),
        });
        const data = await res.json();
        if (data.strikes !== undefined) {
          setStrikes(data.strikes);
          if (onStrikeRecorded) onStrikeRecorded(data.strikes);
          setWarningMessage(`Focus loss recorded (${reason}). Strike ${data.strikes}/3.`);
          setTimeout(() => setWarningMessage(null), 5000);
        }
      } catch (e) {
        console.error("Failed to log strike", e);
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [rollNumber, onStrikeRecorded]);

  const requestFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request error", err);
    }
  };

  return (
    <>
      {warningMessage && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-50 bg-amber-950/90 border border-amber-500/70 text-amber-200 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-md animate-bounce">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="text-xs font-mono">{warningMessage} (3 strikes flags your submission)</div>
        </div>
      )}

      {/* Proctoring HUD bar */}
      <div className="flex items-center gap-4 text-xs font-mono bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-300">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Integrity Guard: Active</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Focus Strikes:</span>
          <span className={`font-bold px-1.5 py-0.5 rounded ${strikes > 0 ? "bg-red-950 text-red-400 border border-red-800" : "bg-slate-800 text-slate-300"}`}>
            {strikes} / 3
          </span>
        </div>
        {!isFullscreen && (
          <button
            onClick={requestFullscreen}
            className="flex items-center gap-1 text-[11px] bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded transition"
          >
            <Maximize2 className="w-3 h-3" />
            Enable Fullscreen
          </button>
        )}
      </div>
    </>
  );
}
