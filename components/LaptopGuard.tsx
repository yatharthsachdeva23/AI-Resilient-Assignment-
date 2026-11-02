"use client";

import React, { useEffect, useState } from "react";
import SecurityBlockScreen from "./SecurityBlockScreen";
import { isIncognitoMode } from "@/lib/incognitoGuard";

interface LaptopGuardProps {
  children: React.ReactNode;
}

export default function LaptopGuard({ children }: LaptopGuardProps) {
  const [blockMessage, setBlockMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    async function runSecurityChecks() {
      // 1. Device Hardware Check (Must be Laptop or Desktop)
      const isWidthValid = window.innerWidth >= 1024 && window.screen.width >= 1024;
      const ua = navigator.userAgent || "";
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

      if (isMobileUA || !isWidthValid) {
        if (isMounted) {
          setBlockMessage("Kindly use your laptop only for this test.");
          setIsVerifying(false);
        }
        return;
      }

      // 2. Incognito / Private Window Check
      try {
        const isPrivate = await isIncognitoMode();
        if (isPrivate) {
          if (isMounted) {
            setBlockMessage("Kya re shaane, yeh sab kya hai? Normally dene ko bola, toh Incognito pe kya karne ko aaya re tu?");
            setIsVerifying(false);
          }
          return;
        }
      } catch (err) {
        console.warn("Incognito check error:", err);
      }

      // 3. Indian IP & VPN Check
      try {
        const res = await fetch("/api/verify-security");
        if (res.ok) {
          const data = await res.json();
          if (data && data.allowed === false && data.error) {
            if (isMounted) {
              setBlockMessage(data.error);
              setIsVerifying(false);
            }
            return;
          }
        }
      } catch (err) {
        console.warn("Security IP check failed:", err);
      }

      if (isMounted) {
        setIsVerifying(false);
      }
    }

    runSecurityChecks();

    function handleResize() {
      const isWidthValid = window.innerWidth >= 1024 && window.screen.width >= 1024;
      if (!isWidthValid) {
        setBlockMessage("Kindly use your laptop only for this test.");
      }
    }

    window.addEventListener("resize", handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  if (blockMessage) {
    return <SecurityBlockScreen message={blockMessage} />;
  }

  if (isVerifying) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center font-mono text-xs text-slate-500"
        style={{ backgroundColor: "#000000" }}
      >
        Verifying secure examination environment...
      </div>
    );
  }

  return <>{children}</>;
}
