import React from "react";

interface DtuLogoProps {
  className?: string;
  size?: number;
}

/**
 * Authentic Delhi Technological University (DTU) Emblem Component
 * Established 1941 (formerly Delhi College of Engineering - DCE)
 */
export default function DtuLogo({ className = "w-10 h-10", size = 40 }: DtuLogoProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`shrink-0 drop-shadow-md ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Delhi Technological University Crest"
    >
      <defs>
        {/* Outer Ring Gradient */}
        <linearGradient id="dtuGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>

        {/* Maroon Shield Gradient */}
        <radialGradient id="dtuMaroonGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7F1D1D" />
          <stop offset="85%" stopColor="#450A0A" />
          <stop offset="100%" stopColor="#1C0505" />
        </radialGradient>

        {/* Flame / Sunburst Gradient */}
        <linearGradient id="dtuFlameGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>

        {/* Circular text path for university name */}
        <path
          id="dtuTextPathTop"
          d="M 18,60 A 42,42 0 1,1 102,60"
          fill="none"
        />
        <path
          id="dtuTextPathBottom"
          d="M 102,60 A 42,42 0 0,1 18,60"
          fill="none"
        />
      </defs>

      {/* 1. Base Outer Rim with Gear / Cog Teeth (Symbolizing Engineering & Technology) */}
      <circle cx="60" cy="60" r="58" fill="#1E293B" stroke="url(#dtuGoldGrad)" strokeWidth="2.5" />

      {/* Cog teeth around outer perimeter */}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <rect
          key={deg}
          x="57.5"
          y="1"
          width="5"
          height="4.5"
          rx="1"
          fill="url(#dtuGoldGrad)"
          transform={`rotate(${deg} 60 60)`}
        />
      ))}

      {/* 2. Inner Rim with Maroon University Field */}
      <circle cx="60" cy="60" r="52" fill="url(#dtuMaroonGrad)" stroke="#B45309" strokeWidth="1.5" />

      {/* 3. Concentric Gold Accent Ring */}
      <circle cx="60" cy="60" r="39" stroke="url(#dtuGoldGrad)" strokeWidth="1.5" strokeDasharray="1.5 1.5" fill="#0F172A" />

      {/* 4. Circular Text: DELHI TECHNOLOGICAL UNIVERSITY & ESTD 1941 */}
      <text fill="#FEF3C7" fontSize="7.2" fontWeight="bold" letterSpacing="0.8px" fontFamily="sans-serif">
        <textPath href="#dtuTextPathTop" startOffset="50%" textAnchor="middle">
          DELHI TECHNOLOGICAL UNIV.
        </textPath>
      </text>

      <text fill="#FCD34D" fontSize="6.8" fontWeight="bold" letterSpacing="1px" fontFamily="sans-serif">
        <textPath href="#dtuTextPathBottom" startOffset="50%" textAnchor="middle">
          ★ ESTD 1941 • DCE ★
        </textPath>
      </text>

      {/* 5. Center Core Shield: Technology Atom + Torch of Knowledge + Open Book */}
      {/* Atomic Orbital Rings (Science & Advanced Technology) */}
      <ellipse
        cx="60"
        cy="60"
        rx="22"
        ry="8"
        stroke="#38BDF8"
        strokeWidth="1.2"
        fill="none"
        opacity="0.85"
        transform="rotate(-30 60 60)"
      />
      <ellipse
        cx="60"
        cy="60"
        rx="22"
        ry="8"
        stroke="#818CF8"
        strokeWidth="1.2"
        fill="none"
        opacity="0.85"
        transform="rotate(30 60 60)"
      />
      <ellipse
        cx="60"
        cy="60"
        rx="22"
        ry="8"
        stroke="#34D399"
        strokeWidth="1.2"
        fill="none"
        opacity="0.85"
        transform="rotate(90 60 60)"
      />

      {/* Center Nucleus Glow */}
      <circle cx="60" cy="60" r="4.5" fill="url(#dtuGoldGrad)" />

      {/* Torch Flame of Learning */}
      <path
        d="M 60,42 C 57,48 55,51 57,55 C 58,57 60,58 60,58 C 60,58 62,57 63,55 C 65,51 63,48 60,42 Z"
        fill="url(#dtuFlameGrad)"
      />

      {/* Open Book of Wisdom at Base of Core */}
      <path
        d="M 50,68 Q 60,65 60,69 Q 60,65 70,68 L 70,72 Q 60,69 60,73 Q 60,69 50,72 Z"
        fill="#F8FAFC"
        stroke="#B45309"
        strokeWidth="0.8"
      />
      {/* Spine line */}
      <line x1="60" y1="69" x2="60" y2="73" stroke="#92400E" strokeWidth="1" />
    </svg>
  );
}
