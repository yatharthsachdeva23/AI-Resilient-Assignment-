"use client";

import React, { useEffect, useState } from "react";
import { Laptop, AlertTriangle } from "lucide-react";

interface LaptopGuardProps {
  children: React.ReactNode;
}

export default function LaptopGuard({ children }: LaptopGuardProps) {
  const [isCompliant, setIsCompliant] = useState<boolean | null>(null);
  const [reason, setReason] = useState<string>("");

  useEffect(() => {
    function evaluateDevice() {
      // 1. Screen size check
      const isWidthValid = window.innerWidth >= 1024 && window.screen.width >= 1024;
      
      // 2. Mobile User-Agent check
      const ua = navigator.userAgent || "";
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

      // 3. Touch only check (ensure fine pointer exists)
      const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

      if (isMobileUA) {
        setIsCompliant(false);
        setReason("Mobile or Tablet device detected. You must open this assignment on a Laptop or Desktop.");
        return;
      }

      if (!isWidthValid) {
        setIsCompliant(false);
        setReason(`Insufficient screen width (${window.innerWidth}px). Full laptop screen (minimum 1024px) is required.`);
        return;
      }

      setIsCompliant(true);
    }

    evaluateDevice();
    window.addEventListener("resize", evaluateDevice);
    return () => window.removeEventListener("resize", evaluateDevice);
  }, []);

  if (isCompliant === null) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">Verifying hardware environment...</div>;
  }

  if (!isCompliant) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-950/60 border border-red-500/50 flex items-center justify-center text-red-400 mb-6 animate-pulse">
          <Laptop className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Dedicated Laptop Required</h2>
        <p className="text-red-400 max-w-md mb-6 text-sm">{reason}</p>
        <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 max-w-sm text-left">
          <div className="flex items-center gap-2 text-slate-200 font-semibold mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Exam Policy Notice:
          </div>
          DTU IT429 examinations require full desktop viewports for simulation sandboxes and hardware device locking. Mobile access, split-screen mobile emulation, and tablets are strictly blocked.
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
