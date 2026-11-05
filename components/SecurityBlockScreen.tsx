"use client";

import React from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";

interface SecurityBlockScreenProps {
  message: string;
}

export default function SecurityBlockScreen({ message }: SecurityBlockScreenProps) {
  const handleResetSession = () => {
    try {
      localStorage.removeItem("dtu_saved_roll");
      localStorage.removeItem("dtu_saved_name");
      localStorage.removeItem("dtu_saved_photo");
      localStorage.removeItem("dtu_session_token");
      sessionStorage.removeItem("dtu_session_token");
      sessionStorage.removeItem("dtu_security_lock");
    } catch {}
    window.location.reload();
  };

  return (
    <div
      className="fixed inset-0 z-[9999999] flex items-center justify-center p-8 select-none font-sans"
      style={{
        backgroundColor: "#000000",
        color: "#ffffff",
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        margin: 0,
        padding: "2rem",
      }}
    >
      <div className="max-w-2xl text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-red-950/60 border border-red-500/40 flex items-center justify-center text-red-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
        <p className="text-xl md:text-2xl font-medium tracking-wide leading-relaxed text-white">
          {message}
        </p>
        <div className="pt-4">
          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-mono transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Device Credentials &amp; Return to Login
          </button>
        </div>
      </div>
    </div>
  );
}
