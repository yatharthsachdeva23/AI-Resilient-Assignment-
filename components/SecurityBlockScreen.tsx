"use client";

import React from "react";

interface SecurityBlockScreenProps {
  message: string;
}

export default function SecurityBlockScreen({ message }: SecurityBlockScreenProps) {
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
      <div className="max-w-2xl text-center">
        <p className="text-xl md:text-2xl font-medium tracking-wide leading-relaxed text-white">
          {message}
        </p>
      </div>
    </div>
  );
}
