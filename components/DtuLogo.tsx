import React from "react";

interface DtuLogoProps {
  className?: string;
  size?: number;
}

/**
 * Authentic Official Delhi Technological University (DTU) Logo
 * Displays the authentic DelTech University seal ("दिल्ली प्रौद्योगिकी विश्वविद्यालय • विज्ञानवान् प्रज्ञानवान् भवतु • ESTD 1941")
 */
export default function DtuLogo({ className = "w-10 h-10", size = 40 }: DtuLogoProps) {
  return (
    <img
      src="/dtu-logo.png"
      alt="Delhi Technological University"
      width={size}
      height={size}
      className={`shrink-0 object-contain drop-shadow-md rounded-full bg-white/10 p-0.5 border border-white/15 ${className}`}
    />
  );
}
