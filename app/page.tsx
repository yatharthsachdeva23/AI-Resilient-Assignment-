"use client";

import React, { useState, useEffect } from "react";
import LaptopGuard from "@/components/LaptopGuard";
import SecurityBlockScreen from "@/components/SecurityBlockScreen";
import AntiAiBanner from "@/components/AntiAiBanner";
import WebcamCapture from "@/components/WebcamCapture";
import Lab1Gan from "@/components/labs/Lab1Gan";
import Lab2Vae from "@/components/labs/Lab2Vae";
import Lab3Lstm from "@/components/labs/Lab3Lstm";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { getDeterministicHardwareId } from "@/lib/deviceFingerprint";
import { generateClientCryptoProof } from "@/lib/webCryptoChallenge";
import DtuLogo from "@/components/DtuLogo";
import { Award, Timer, Shield, ShieldAlert, CheckCircle2, XCircle, ChevronRight, User, ArrowLeft, Camera, RefreshCw, Info, Calculator, AlertTriangle, X, Eye, EyeOff } from "lucide-react";

export default function StudentPortal() {
  const [isExamLocked, setIsExamLocked] = useState(false);
  const [isCheckingExamStatus, setIsCheckingExamStatus] = useState(true);
  const [isRefreshingLockStatus, setIsRefreshingLockStatus] = useState(false);

  const [rollNumber, setRollNumber] = useState("");
  const [studentName, setStudentName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [livenessProof, setLivenessProof] = useState<any | null>(null);
  const [biometricProofToken, setBiometricProofToken] = useState<string>("");
  const [sessionToken, setSessionToken] = useState<string>("");
  const [attestationSeed, setAttestationSeed] = useState<string>("");
  const [assignmentData, setAssignmentData] = useState<any | null>(null);

  const [sessionActive, setSessionActive] = useState(false);
  const [studentProgress, setStudentProgress] = useState<any>(null);
  const [activeLab, setActiveLab] = useState<"hub" | "gan" | "vae" | "lstm">("hub");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [securityBlockMessage, setSecurityBlockMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  const checkExamStatus = async (): Promise<boolean> => {
    try {
      const res = await fetch(`/api/exam-status?_t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const locked = Boolean(data?.locked);
        setIsExamLocked(locked);
        if (locked) {
          setSessionActive(false);
        }
        return locked;
      }
    } catch {
      // Keep current state on transient network failure
    }
    return isExamLocked;
  };

  // Initialize hardware device ID & check live exam lock status
  useEffect(() => {
    async function initDevice() {
      const finalId = getDeterministicHardwareId();
      setDeviceId(finalId);

      const locked = await checkExamStatus();
      setIsCheckingExamStatus(false);
      if (locked) {
        setSessionActive(false);
        return;
      }

      // Restore existing session if present
      const savedRoll = localStorage.getItem("dtu_saved_roll");
      const savedName = localStorage.getItem("dtu_saved_name");
      const savedToken = sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token");
      const savedSeed = sessionStorage.getItem("dtu_attestation_seed") || localStorage.getItem("dtu_attestation_seed");
      if (savedToken) setSessionToken(savedToken);
      if (savedSeed) setAttestationSeed(savedSeed);
      if (savedRoll && savedName) {
        setRollNumber(savedRoll);
        setStudentName(savedName);
        reconnectSession(savedRoll, savedName, savedToken || undefined);
      }
    }

    initDevice();
  }, []);

  // Re-sync exam lock status when candidate returns to browser tab
  useEffect(() => {
    const handleVisibilityCheck = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        checkExamStatus();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityCheck);
    return () => document.removeEventListener("visibilitychange", handleVisibilityCheck);
  }, []);

  // Timer counter
  useEffect(() => {
    let timer: any = null;
    if (sessionActive) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [sessionActive]);

  const reconnectSession = async (roll: string, name: string, token?: string) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/session?rollNumber=${encodeURIComponent(roll)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        if (errData?.code === "EXAMINATION_LOCKED") {
          setIsExamLocked(true);
          setSessionActive(false);
          return;
        }
      }
      if (res.ok) {
        const data = await res.json();
        if (data.student) {
          setSessionToken(token);
          setSessionActive(true);
          setStudentProgress(data.student);
          if (data.student.deviceId && data.student.deviceId !== "unassigned") {
            setDeviceId(data.student.deviceId);
            try {
              localStorage.setItem("dtu_device_id", data.student.deviceId);
              document.cookie = `dtu_device_id=${data.student.deviceId}; path=/; max-age=31536000; SameSite=Lax`;
            } catch (e) {}
          }
          if (data.assignment) setAssignmentData(data.assignment);
          if (data.attestationSeed) {
            setAttestationSeed(data.attestationSeed);
            sessionStorage.setItem("dtu_attestation_seed", data.attestationSeed);
            localStorage.setItem("dtu_attestation_seed", data.attestationSeed);
          }
          return;
        }
      }
      // If token expired, clear it cleanly so user can re-authenticate
      sessionStorage.removeItem("dtu_session_token");
      localStorage.removeItem("dtu_session_token");
      setSessionToken("");
    } catch {
      // Ignore background network errors on auto-reconnect
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim() || !password.trim() || !deviceId) return;

    if (!capturedPhoto || !livenessProof) {
      setIsPhotoModalOpen(true);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      let cryptoProof: string | undefined;
      try {
        cryptoProof = await generateClientCryptoProof(rollNumber.trim().toUpperCase());
      } catch (err) {
        console.warn("Client crypto proof error:", err);
      }

      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber: rollNumber.trim().toUpperCase(),
          password: password.trim(),
          studentName: studentName.trim() || undefined,
          deviceId,
          photoBase64: capturedPhoto,
          livenessProof,
          proofToken: biometricProofToken,
          cryptoProof,
        }),
      });
      const data = await res.json();

      if (data.success) {
        if (data.sessionToken) {
          setSessionToken(data.sessionToken);
          sessionStorage.setItem("dtu_session_token", data.sessionToken);
          localStorage.setItem("dtu_session_token", data.sessionToken);
        }
        if (data.attestationSeed) {
          setAttestationSeed(data.attestationSeed);
          sessionStorage.setItem("dtu_attestation_seed", data.attestationSeed);
          localStorage.setItem("dtu_attestation_seed", data.attestationSeed);
        }
        if (data.assignment) {
          setAssignmentData(data.assignment);
        }
        localStorage.setItem("dtu_saved_roll", rollNumber.trim().toUpperCase());
        localStorage.setItem("dtu_saved_name", studentName.trim());
        localStorage.setItem("dtu_saved_photo", capturedPhoto);
        if (data.student?.deviceId && data.student.deviceId !== "unassigned") {
          setDeviceId(data.student.deviceId);
          try {
            localStorage.setItem("dtu_device_id", data.student.deviceId);
            document.cookie = `dtu_device_id=${data.student.deviceId}; path=/; max-age=31536000; SameSite=Lax`;
          } catch (e) {}
        }
        setSessionActive(true);
        setStudentProgress(data.student);
      } else if (res.status === 403 && data.error) {
        if (data.code === "EXAMINATION_LOCKED") {
          setIsExamLocked(true);
          setSessionActive(false);
          setErrorMsg(null);
          return;
        }
        const terminalCodes = [
          "FOREIGN_IP_BLOCKED",
          "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
          "SAME_DEVICE_ANOTHER_STUDENT_BLOCKED",
          "DEVICE_SWITCH_PROHIBITED",
          "SCANNER_IP_LOCKED",
          "AUTOMATED_AGENT_REFUSAL",
        ];
        if (terminalCodes.includes(data.code)) {
          setSecurityBlockMessage(data.error);
        } else {
          setErrorMsg(data.error || "Webcam verification failed. Please try capturing your photo again.");
          setCapturedPhoto(null);
          setLivenessProof(null);
        }
      } else {
        setErrorMsg(data.error || "Failed to initialize exam session.");
      }
    } catch {
      setErrorMsg("Network error connecting to exam server.");
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProgress = async () => {
    try {
      const activeToken =
        sessionToken ||
        (typeof window !== "undefined"
          ? sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token") || ""
          : "");

      const res = await fetch(`/api/session?rollNumber=${encodeURIComponent(rollNumber)}`, {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });
      const data = await res.json();
      if (res.status === 403 && data?.code === "EXAMINATION_LOCKED") {
        setIsExamLocked(true);
        setSessionActive(false);
        return;
      }
      if (data.student) {
        setStudentProgress(data.student);
      }
      if (data.assignment) {
        setAssignmentData(data.assignment);
      }
      if (data.attestationSeed) {
        setAttestationSeed(data.attestationSeed);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Real-time EXIT telemetry tracking (pagehide / beforeunload / window close)
  useEffect(() => {
    if (!sessionActive || !studentProgress?.rollNumber) return;

    const reportExit = () => {
      const payload = JSON.stringify({
        eventType: "EXIT",
        rollNumber: studentProgress.rollNumber,
        studentName: studentProgress.studentName,
        deviceId: studentProgress.deviceId,
        details: "Candidate closed browser tab or exited exam session",
      });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/session/log-event", payload);
      } else {
        fetch("/api/session/log-event", {
          method: "POST",
          body: payload,
          keepalive: true,
          headers: { "Content-Type": "application/json" },
        }).catch(() => {});
      }
    };

    window.addEventListener("pagehide", reportExit);
    window.addEventListener("beforeunload", reportExit);

    return () => {
      window.removeEventListener("pagehide", reportExit);
      window.removeEventListener("beforeunload", reportExit);
    };
  }, [sessionActive, studentProgress]);

  // Proctored Clipboard Copy Gate: Restricts copying strictly to allowed task instructions (.copiable-instructions)
  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return;

      const anchor = selection.anchorNode;
      const focus = selection.focusNode;
      const anchorEl = anchor?.nodeType === Node.ELEMENT_NODE ? (anchor as Element) : anchor?.parentElement;
      const focusEl = focus?.nodeType === Node.ELEMENT_NODE ? (focus as Element) : focus?.parentElement;

      // Allow copying only within form inputs or explicitly designated instruction containers
      const isAnchorAllowed = Boolean(
        anchorEl?.closest(".copiable-instructions, input, textarea")
      );
      const isFocusAllowed = Boolean(
        focusEl?.closest(".copiable-instructions, input, textarea")
      );

      if (!isAnchorAllowed && !isFocusAllowed) {
        e.preventDefault();
      }
    };

    document.addEventListener("copy", handleCopy);
    return () => document.removeEventListener("copy", handleCopy);
  }, []);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (securityBlockMessage) {
    return <SecurityBlockScreen message={securityBlockMessage} />;
  }

  return (
    <LaptopGuard>
      <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col font-sans select-none">
        <AntiAiBanner rollNumber={rollNumber} />

        {/* Global Navigation Bar */}
        <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <DtuLogo className="w-11 h-11" size={44} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-wide text-white">DELHI TECHNOLOGICAL UNIVERSITY</span>
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800/70 font-mono px-2 py-0.5 rounded">
                  B.Tech IT429
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">Department of Information Technology &bull; Internal Lab Assessment</p>
            </div>
          </div>

          {sessionActive && !isExamLocked && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300">
                <Timer className="w-4 h-4 text-cyan-400" />
                <span>Elapsed:</span>
                <span className="font-bold text-white">{formatTimer(elapsedSeconds)}</span>
              </div>

              {/* Verified Photo Avatar */}
              {studentProgress?.photoBase64 && (
                <div className="w-8 h-8 rounded-full border border-cyan-500/50 overflow-hidden shrink-0 shadow-md">
                  <img src={studentProgress.photoBase64} alt="Student" className="w-full h-full object-cover" />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (studentProgress?.rollNumber) {
                    const payload = JSON.stringify({
                      eventType: "EXIT",
                      rollNumber: studentProgress.rollNumber,
                      studentName: studentProgress.studentName,
                      deviceId: studentProgress.deviceId,
                      details: "Candidate clicked 'Exit Session' button",
                    });
                    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
                      navigator.sendBeacon("/api/session/log-event", payload);
                    } else {
                      fetch("/api/session/log-event", {
                        method: "POST",
                        body: payload,
                        headers: { "Content-Type": "application/json" },
                      }).catch(() => {});
                    }
                  }
                  localStorage.removeItem("dtu_saved_roll");
                  localStorage.removeItem("dtu_saved_name");
                  localStorage.removeItem("dtu_saved_photo");
                  sessionStorage.removeItem("dtu_security_lock");
                  setSecurityBlockMessage(null);
                  setPassword("");
                  setSessionActive(false);
                  setStudentProgress(null);
                  setActiveLab("hub");
                }}
                className="text-xs font-mono text-slate-400 hover:text-red-400 bg-slate-900 border border-slate-800 hover:border-red-900/50 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                title="Exit session / clear local cache"
              >
                Exit Session
              </button>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto p-6 flex flex-col justify-center items-center">
          {isCheckingExamStatus ? (
            <div className="max-w-sm w-full mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl text-center space-y-4">
              <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
              <p className="text-xs font-mono text-slate-300">Verifying examination portal status...</p>
            </div>
          ) : isExamLocked ? (
            /* Official DTU Examination Concluded / Locked Screen */
            <div className="max-w-xl w-full mx-auto bg-slate-900/90 border border-cyan-500/30 rounded-3xl p-8 sm:p-10 backdrop-blur-xl shadow-2xl text-center space-y-6">
              <div className="flex items-center justify-center mx-auto mb-2">
                <DtuLogo className="w-20 h-20 shadow-lg" size={80} />
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[11px] font-mono text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>EXAMINATION CONCLUDED &bull; SUBMISSIONS LOCKED</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight pt-2">
                  Thank You for Attempting!
                </h1>
                <p className="text-xs font-mono text-cyan-400">
                  Department of Information Technology &bull; DTU IT429
                </p>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
                The examination submission window has officially concluded. Candidate sessions, live proctoring telemetry, and lab evaluations are now locked for academic assessment.
              </p>

              {/* Status Details Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Portal Status</span>
                  <span className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Locked
                  </span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Submissions</span>
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Recorded
                  </span>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Evaluation</span>
                  <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    Faculty Review
                  </span>
                </div>
              </div>

              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 text-xs font-mono text-slate-400 space-y-1.5">
                <div className="text-slate-300 font-bold flex items-center justify-center gap-1.5">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <span>Academic Integrity &amp; Session Archive</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  All model artifacts, latent exploration vectors, recurrent forget gates, and multimodal biometric proofs have been securely archived. No further attempts or modifications are permitted.
                </p>
              </div>

              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={async () => {
                    setIsRefreshingLockStatus(true);
                    const locked = await checkExamStatus();
                    if (!locked) {
                      const savedRoll = localStorage.getItem("dtu_saved_roll");
                      const savedName = localStorage.getItem("dtu_saved_name");
                      const savedToken =
                        sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token");
                      if (savedRoll && savedName) {
                        setRollNumber(savedRoll);
                        setStudentName(savedName);
                        await reconnectSession(savedRoll, savedName, savedToken || undefined);
                      }
                    }
                    setIsRefreshingLockStatus(false);
                  }}
                  disabled={isRefreshingLockStatus}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300 hover:text-cyan-300 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLockStatus ? "animate-spin text-cyan-400" : ""}`} />
                  <span>{isRefreshingLockStatus ? "Checking Status..." : "Refresh Portal Status"}</span>
                </button>
              </div>

              <div className="pt-2 text-[11px] text-slate-500 font-mono">
                Delhi Technological University &bull; Shahbad Daulatpur, Bawana Road, Delhi-110042
              </div>
            </div>
          ) : !sessionActive ? (
            /* Student Onboarding & Camera Verification Modal */
            <div className="max-w-md w-full mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl">
              <div className="text-center mb-6">
                <div className="flex items-center justify-center mx-auto mb-3">
                  <DtuLogo className="w-16 h-16" size={64} />
                </div>
                <h2 className="text-xl font-bold text-white mb-0.5">Student Examination Entry</h2>
                <p className="text-[11px] font-mono text-cyan-400 mb-1">
                  Department of Information Technology &bull; Internal Lab Practical
                </p>
                <p className="text-xs text-slate-400">
                  Authenticate your official DTU credentials and capture identity snapshot.
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-950/70 border border-red-500/60 text-red-200 text-xs p-3.5 rounded-xl mb-5 font-mono leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleStartExam} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">DTU Roll Number:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 23/XX/YYY"
                    value={rollNumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRollNumber(val);
                      setErrorMsg(null);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">Assigned Examination Password:</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Enter your assigned 8-character password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-cyan-500 transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
                      tabIndex={-1}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono mt-1">
                    Enter the unique security key issued to your DTU roll number.
                  </p>
                </div>

                {/* Webcam Snapshot Box */}
                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">Identity Verification Photo:</label>
                  {!capturedPhoto ? (
                    <button
                      type="button"
                      onClick={() => setIsPhotoModalOpen(true)}
                      className="w-full py-3 bg-slate-950 border border-dashed border-slate-700 hover:border-cyan-500 rounded-xl text-xs font-mono text-cyan-400 flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Camera className="w-4 h-4" /> Take Webcam Verification Photo
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-emerald-500/60 shrink-0">
                        <img src={capturedPhoto} alt="Snapshot" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Photo Verified
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCapturedPhoto(null);
                            setLivenessProof(null);
                            setIsPhotoModalOpen(true);
                          }}
                          className="text-[10px] text-slate-400 hover:text-white underline font-mono cursor-pointer"
                        >
                          Retake Photo
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-xl text-[11px] font-mono text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Laptop Session ID:</span>
                    <span className="text-cyan-400">{deviceId || "Generating..."}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Proctoring Policy:</span>
                    <span className="text-emerald-400">1 Student Per Dedicated Laptop</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !deviceId}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider transition shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? "Binding Examination Session..." : "Enter Practical Labs"}
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("dtu_saved_roll");
                      localStorage.removeItem("dtu_saved_name");
                      localStorage.removeItem("dtu_saved_photo");
                      sessionStorage.removeItem("dtu_security_lock");
                      setSecurityBlockMessage(null);
                      setRollNumber("");
                      setStudentName("");
                      setCapturedPhoto(null);
                      setSessionActive(false);
                      setStudentProgress(null);
                    }}
                    className="text-[11px] font-mono text-slate-500 hover:text-slate-300 underline cursor-pointer transition"
                  >
                    Reset Cached Device Credentials / Test Different Roll
                  </button>
                </div>
              </form>
            </div>
          ) : activeLab === "hub" ? (
            /* Main Dashboard Overview Hub */
            <div className="space-y-6">
              {/* AI Detection Notice on Exam Completion */}
              {studentProgress?.isFlagged && studentProgress?.ganAttempted && studentProgress?.vaeAttempted && studentProgress?.lstmAttempted && (() => {
                const penaltyCycles = (studentProgress.aiPenaltyCycles || 0) + 1;
                const cumulativePenaltyMarks = penaltyCycles * 5;

                return (
                  <div className="bg-red-950/80 border border-red-500/80 rounded-2xl p-6 text-center space-y-3.5 shadow-xl">
                    <div className="flex items-center justify-center gap-2 text-red-400 font-bold text-sm font-mono uppercase tracking-wide">
                      <ShieldAlert className="w-5 h-5 text-red-400" />
                      Careless Use of AI / Carelessly Copying to AI Detected &bull; Penalty: -{cumulativePenaltyMarks} Marks
                    </div>
                    <p className="text-xs text-red-200 max-w-xl mx-auto font-mono leading-relaxed">
                      <strong>Careless use of AI / carelessly copying and giving to AI is detected.</strong> We recommend using your own brain along with AI to do work correctly; don't use AI blindly. In accordance with academic integrity guidelines, all module marks for this attempt have been revoked and a penalty of <strong>{cumulativePenaltyMarks} marks</strong> ({penaltyCycles > 1 ? `${penaltyCycles} violation cycles &times; 5 marks` : "flat 5 marks"}) has been applied.
                    </p>

                    {/* Detected AI Violation Areas */}
                    <div className="bg-red-950/90 border border-red-800/80 rounded-xl p-3.5 max-w-md mx-auto text-left space-y-2 font-mono text-xs">
                      <div className="text-red-300 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                        Detected AI Violation Areas:
                      </div>
                      <div className="space-y-1 pl-5">
                        {(studentProgress.flaggedLabs && studentProgress.flaggedLabs.length > 0
                          ? studentProgress.flaggedLabs
                          : ["Autonomous Agent Execution Pattern Detected"]
                        ).map((lab: string, idx: number) => (
                          <div key={idx} className="text-red-200 text-xs flex items-center justify-between">
                            <span>&bull; {lab}</span>
                            <span className="text-red-400/80 font-mono text-[10px] bg-red-900/40 px-1.5 py-0.5 rounded border border-red-700/50">AI Flagged</span>
                          </div>
                        ))}
                      </div>
                      <div className="text-[11px] text-red-300 pt-1.5 border-t border-red-900/60 flex justify-between font-bold">
                        <span>Attempt AI Penalty:</span>
                        <span className="text-red-400 font-mono text-sm">-5 Marks (Flat)</span>
                      </div>
                      {penaltyCycles > 1 && (
                        <div className="text-[11px] text-red-300 flex justify-between font-bold">
                          <span>Total Cumulative Deductions ({penaltyCycles} cycles):</span>
                          <span className="text-red-400 font-mono text-sm">-{cumulativePenaltyMarks} Marks</span>
                        </div>
                      )}
                      <div className="text-[11px] text-slate-300 flex justify-between font-bold">
                        <span>Violating Attempt Score:</span>
                        <span className="text-red-400 font-mono text-sm">
                          -{cumulativePenaltyMarks} / 100
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 max-w-md mx-auto font-sans">
                      To re-attempt the examination manually, click the reset button below. The <strong>-{cumulativePenaltyMarks} marks penalty</strong> remains on record: your subsequent re-attempt composite score will be calculated as <strong>(Next Attempt Best Score) - {cumulativePenaltyMarks} Marks</strong>.
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={isResetting}
                        onClick={async () => {
                          if (isResetting || !studentProgress?.rollNumber) return;
                          setIsResetting(true);
                          try {
                            const activeToken =
                              sessionToken ||
                              (typeof window !== "undefined"
                                ? sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token") || ""
                                : "");
                            const res = await fetch("/api/session", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
                              },
                              body: JSON.stringify({
                                action: "RESET",
                                rollNumber: studentProgress.rollNumber,
                                sessionToken: activeToken,
                              }),
                            });
                            const data = await res.json();
                            if (data.success && data.student) {
                              setStudentProgress(data.student);
                              setActiveLab("hub");
                              return;
                            }
                          } catch (e) {
                            console.error("Reset error:", e);
                          } finally {
                            setIsResetting(false);
                          }
                        }}
                        className={`px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-red-950 ${
                          isResetting ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                        }`}
                      >
                        {isResetting ? "Resetting Session..." : "Reset Examination Session"}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Overall Score & Student Banner */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-6 shadow-xl">
                <div className="flex items-center gap-4">
                  {studentProgress?.photoBase64 && (
                    <div className="w-16 h-16 rounded-2xl border-2 border-cyan-500/60 overflow-hidden shadow-lg shrink-0">
                      <img src={studentProgress.photoBase64} alt="Student" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-white">{studentProgress?.studentName}</h3>
                    <div className="text-xs font-mono text-cyan-400 mt-0.5">Roll No: {studentProgress?.rollNumber}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>Session Locked: {studentProgress?.deviceId}</span>
                      <span>&bull;</span>
                      <span className="text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                        System Attempt #{studentProgress?.systemAttemptNumber || (studentProgress?.aiPenaltyCycles ? studentProgress.aiPenaltyCycles + 1 : 1)}
                      </span>
                      <span>&bull;</span>
                      <span>Untimed Assessment Mode</span>
                    </div>
                  </div>
                </div>

                {/* Overall Score Badge */}
                {(() => {
                  const allLabsAttempted = !!(studentProgress?.ganAttempted && studentProgress?.vaeAttempted && studentProgress?.lstmAttempted);
                  const isAiRevealed = !!(studentProgress?.isFlagged && allLabsAttempted);
                  const penaltyCycles = (studentProgress?.aiPenaltyCycles || 0);
                  const priorPenaltyMarks = penaltyCycles > 0 ? penaltyCycles * 5 : 0;
                  const activePenaltyMarks = isAiRevealed ? ((penaltyCycles + 1) * 5) : priorPenaltyMarks;

                  const attemptedCount = [
                    studentProgress?.ganAttempted,
                    studentProgress?.vaeAttempted,
                    studentProgress?.lstmAttempted,
                  ].filter(Boolean).length;

                  let displayScore: number;
                  if (isAiRevealed) {
                    displayScore = -activePenaltyMarks;
                  } else if (!allLabsAttempted) {
                    displayScore = -priorPenaltyMarks;
                  } else {
                    displayScore = studentProgress?.overallScore ?? 0;
                  }

                  return (
                    <div className="bg-slate-950 border border-slate-800 px-6 py-4 rounded-2xl text-center min-w-[220px] shadow-inner relative">
                      <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-400" />
                        <span>Composite Best Score:</span>
                        <button
                          type="button"
                          onClick={() => setShowScoreBreakdown(true)}
                          title="View complete final score calculation and penalty deductions"
                          className="p-1 rounded-full hover:bg-slate-800 text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-3xl font-bold font-mono">
                        {isAiRevealed ? (
                          <>
                            <span className="text-red-400">-{activePenaltyMarks}</span>{" "}
                            <span className="text-slate-400 text-lg">/ 100</span>
                          </>
                        ) : !allLabsAttempted ? (
                          priorPenaltyMarks > 0 ? (
                            <>
                              <span className="text-amber-400 font-mono">-{priorPenaltyMarks}</span>{" "}
                              <span className="text-slate-400 text-lg">/ 100</span>
                            </>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )
                        ) : (
                          <>
                            <span
                              className={
                                displayScore >= 70
                                  ? "text-emerald-400"
                                  : displayScore >= 40
                                  ? "text-cyan-400"
                                  : displayScore >= 0
                                  ? "text-amber-400"
                                  : "text-red-400"
                              }
                            >
                              {displayScore}
                            </span>{" "}
                            <span className="text-slate-400 text-lg">/ 100</span>
                          </>
                        )}
                      </div>
                      {isAiRevealed ? (
                        <div className="text-[10px] text-red-400 font-mono mt-1 font-bold">
                          STATUS: REVOKED (CARELESS AI DETECTED &bull; -{activePenaltyMarks} / 100)
                        </div>
                      ) : !allLabsAttempted ? (
                        <div className="space-y-0.5 mt-1">
                          {priorPenaltyMarks > 0 ? (
                            <>
                              <div className="text-[10px] text-amber-400 font-mono font-bold">
                                Penalty Baseline: -{priorPenaltyMarks} Marks
                              </div>
                              <div className="text-[9px] text-slate-400 font-mono space-y-0.5">
                                <div>Reattempting Labs ({attemptedCount}/3 Done)</div>
                                <div>Composite recalculates once all labs complete</div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-[10px] text-amber-400/90 font-mono font-semibold">
                                In Progress ({attemptedCount} of 3 Labs Done)
                              </div>
                              <div className="text-[9px] text-slate-500 font-mono">
                                Composite score calculated once all 3 labs are complete
                              </div>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5 mt-1">
                          {priorPenaltyMarks > 0 ? (
                            <>
                              <div className="text-[10px] text-emerald-400 font-mono font-bold">
                                ✓ Clean Re-attempt Verified
                              </div>
                              <div className="text-[9px] text-slate-400 font-mono">
                                Includes -{priorPenaltyMarks} marks penalty deduction from raw average
                              </div>
                            </>
                          ) : (
                            <div className="text-[10px] text-slate-500 font-mono">
                              Average across all 3 labs
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Score Calculation Breakdown Modal */}
              {showScoreBreakdown && (() => {
                const ganScore = studentProgress?.ganScore || 0;
                const vaeScore = studentProgress?.vaeScore || 0;
                const lstmScore = studentProgress?.lstmScore || 0;
                const ganAttempted = !!studentProgress?.ganAttempted;
                const vaeAttempted = !!studentProgress?.vaeAttempted;
                const lstmAttempted = !!studentProgress?.lstmAttempted;

                const attemptedCount = [ganAttempted, vaeAttempted, lstmAttempted].filter(Boolean).length;
                const allAttempted = ganAttempted && vaeAttempted && lstmAttempted;

                const rawAverage = allAttempted
                  ? Math.round((ganScore + vaeScore + lstmScore) / 3)
                  : 0;

                const isCurrentlyFlagged = !!(studentProgress?.isFlagged && allAttempted);
                const isReattemptCycle = !isCurrentlyFlagged && (studentProgress?.aiPenaltyCycles || 0) > 0;
                const penaltyCycles = (studentProgress?.aiPenaltyCycles || 0) + (isCurrentlyFlagged ? 1 : 0);
                const penaltyMarks = penaltyCycles * 5;

                let finalScore: number;
                let formulaExplanation: string;

                if (isCurrentlyFlagged) {
                  // Violating attempt is scored purely as -5 only (marks revoked)
                  finalScore = -penaltyMarks;
                  formulaExplanation = `Flagged Attempt Score: Purely -${penaltyMarks} Marks (Module credits revoked)`;
                } else if (!allAttempted) {
                  finalScore = -((studentProgress?.aiPenaltyCycles || 0) * 5);
                  formulaExplanation = `Assessment In Progress: ${attemptedCount} of 3 labs done. Final score updates after every lab is done.`;
                } else if (isReattemptCycle) {
                  // Reattempts scored as (New Best Score - 5)
                  finalScore = rawAverage - penaltyMarks;
                  formulaExplanation = `Re-attempt Formula: Base Average (${rawAverage}) - Deduction (${penaltyMarks})`;
                } else {
                  finalScore = rawAverage;
                  formulaExplanation = `Standard Formula: Average of 3 modules (${rawAverage}) - Deductions (0)`;
                }

                const flaggedLabsList: string[] = studentProgress?.flaggedLabs && studentProgress.flaggedLabs.length > 0
                  ? studentProgress.flaggedLabs
                  : [];

                return (
                  <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 font-mono text-xs animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-2 text-white font-bold text-sm">
                          <Calculator className="w-4 h-4 text-cyan-400" />
                          <span>Final Grade Calculation Breakdown</span>
                        </div>
                        <button
                          onClick={() => setShowScoreBreakdown(false)}
                          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {isCurrentlyFlagged ? (
                          <div className="bg-red-950/70 border border-red-500/50 rounded-2xl p-3.5 space-y-2">
                            <div className="text-red-300 font-bold flex items-center gap-1.5">
                              <ShieldAlert className="w-4 h-4 text-red-400" />
                              Attempt Disqualified: Careless Use of AI / Carelessly Copying to AI Detected
                            </div>
                            <div className="text-[11px] text-red-200/90 leading-relaxed font-sans">
                              <strong>Careless use of AI / carelessly copying and giving to AI is detected.</strong> We recommend using your own brain along with AI to do work correctly; don't use AI blindly. In accordance with DTU Academic Integrity regulations, all module scores for this attempt have been voided and this attempt is scored purely as <strong className="text-white">-{penaltyMarks} / 100</strong>.
                            </div>
                            <div className="text-[11px] text-slate-300 pt-1.5 border-t border-red-900/60 font-sans">
                              When you reset and re-attempt manually, your initial baseline remains <strong>-{penaltyMarks} / 100</strong>. Your final composite grade upon completion will be calculated as: <span className="text-cyan-300 font-bold font-mono">(Next Attempt Best Score) - {penaltyMarks}</span>.
                            </div>
                          </div>
                        ) : isReattemptCycle ? (
                          <div className="bg-cyan-950/50 border border-cyan-500/40 rounded-2xl p-3.5 space-y-1.5">
                            <div className="text-cyan-300 font-bold flex items-center gap-1.5">
                              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                              Manual Re-attempt Active
                            </div>
                            <div className="text-[11px] text-slate-300 leading-relaxed font-sans">
                              You are completing a manual re-attempt following an AI detection penalty. Your baseline score is <span className="text-red-400 font-bold font-mono">-{penaltyMarks}</span>. When you complete modules, your new grade will be <span className="text-emerald-400 font-bold font-mono">(New Best Score) - {penaltyMarks} Marks</span>.
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 font-sans leading-relaxed">
                            Your composite grade is determined by the average across the 3 curriculum lab units minus any Academic Integrity deductions:
                          </div>
                        )}

                        {/* Component Scores Table */}
                        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-cyan-400" />
                              Lab 1: GAN Image Synthesis:
                            </span>
                            <span className="font-bold text-white">
                              {ganAttempted ? `${ganScore} / 100` : "0 / 100 (Pending)"}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-purple-400" />
                              Lab 2: VAE Latent Exploration:
                            </span>
                            <span className="font-bold text-white">
                              {vaeAttempted ? `${vaeScore} / 100` : "0 / 100 (Pending)"}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              Lab 3: LSTM Recurrent Memory:
                            </span>
                            <span className="font-bold text-white">
                              {lstmAttempted ? `${lstmScore} / 100` : "0 / 100 (Pending)"}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-slate-400">
                            <span>Base Component Average:</span>
                            <span className="text-white font-bold">
                              {allAttempted ? `${rawAverage} / 100` : `Pending (${attemptedCount} / 3 Completed)`}
                            </span>
                          </div>
                        </div>

                        {/* Deductions Section */}
                        <div className={`p-3.5 rounded-2xl border ${penaltyMarks > 0 ? "bg-red-950/40 border-red-500/40" : "bg-slate-950 border-slate-800"} space-y-1.5`}>
                          <div className="flex justify-between items-center">
                            <span className={penaltyMarks > 0 ? "text-red-400 font-bold flex items-center gap-1.5" : "text-slate-400"}>
                              {penaltyMarks > 0 && <ShieldAlert className="w-3.5 h-3.5 text-red-400" />}
                              AI Integrity Deductions:
                            </span>
                            <span className={`font-bold ${penaltyMarks > 0 ? "text-red-400 font-mono" : "text-emerald-400"}`}>
                              {penaltyMarks > 0 ? `-${penaltyMarks} Marks` : "0 Marks (Clean)"}
                            </span>
                          </div>

                          {penaltyMarks > 0 && (
                            <div className="text-[11px] text-red-300/90 pl-5 space-y-1 pt-1">
                              <div className="font-semibold text-slate-400">Detected Violation Areas (Flat -5 for whole attempt):</div>
                              {flaggedLabsList.map((lab, i) => (
                                <div key={i} className="text-red-300 flex items-center justify-between">
                                  <span>&bull; {lab}</span>
                                  <span className="text-red-400/80 font-mono text-[10px] bg-red-900/40 px-1.5 py-0.5 rounded border border-red-700/50">AI Flagged</span>
                                </div>
                              ))}
                              <div className="text-[10px] text-slate-400 pt-1.5 italic font-sans">
                                * Note: Total penalty is -5 marks flat for the entire attempt regardless of how many labs triggered detection.
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Final Calculation Equation */}
                        <div className="bg-slate-950 border border-cyan-500/30 rounded-2xl p-4 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Total Composite Score</div>
                            <div className="text-[11px] text-cyan-400 font-mono mt-0.5">
                              {formulaExplanation}
                            </div>
                          </div>
                          <div className="text-2xl font-bold font-mono">
                            <span
                              className={
                                finalScore >= 70
                                  ? "text-emerald-400"
                                  : finalScore >= 40
                                  ? "text-cyan-400"
                                  : finalScore >= 0
                                  ? "text-amber-400"
                                  : "text-red-400"
                              }
                            >
                              {finalScore}
                            </span>
                            <span className="text-slate-400 text-sm"> / 100</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => setShowScoreBreakdown(false)}
                        className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition cursor-pointer font-mono"
                      >
                        Close Breakdown
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* 3 Component Cards */}
              {(() => {
                const allDone = !!(studentProgress?.ganAttempted && studentProgress?.vaeAttempted && studentProgress?.lstmAttempted);
                const isAiRevealed = !!(studentProgress?.isFlagged && allDone);

                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Lab 1: GAN */}
                    <div className={`bg-slate-900/80 border rounded-3xl p-6 flex flex-col justify-between transition-all shadow-xl group ${
                      isAiRevealed ? "border-red-500/50 hover:border-red-400" : "border-slate-800 hover:border-cyan-500/50"
                    }`}>
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
                            Unit 3 &amp; 4: GANs
                          </span>
                          {studentProgress?.ganAttempted ? (
                            <span className={`flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-lg font-bold border ${
                              isAiRevealed
                                ? "bg-red-950/80 border-red-800 text-red-300"
                                : "bg-emerald-950 border-emerald-800 text-emerald-300"
                            }`}>
                              {isAiRevealed ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 text-red-400" /> Revoked (0/100)
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Attempted
                                </>
                              )}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">
                              Not Attempted
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-white mb-2 group-hover:text-cyan-300 transition">
                          1. Image Synthesis &amp; Discrimination
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed mb-4">
                          Craft an image with any text-to-image AI tool satisfying 5 strict spatial &amp; attribute constraints. Evaluated by Gemini 1.5 Flash Vision.
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-slate-800/80">
                        <div className="flex justify-between items-center text-xs font-mono">
                          <span className="text-slate-400">Personal Best:</span>
                          <span className={`text-lg font-bold ${isAiRevealed ? "text-red-400 font-mono" : "text-cyan-400"}`}>
                            {isAiRevealed ? 0 : (studentProgress?.ganScore || 0)} / 100
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-mono text-slate-500">
                          <span>Total Attempts:</span>
                          <span>{studentProgress?.ganAttempts || 0}</span>
                        </div>
                        <button
                          onClick={() => {
                            if (isAiRevealed) {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            } else {
                              setActiveLab("gan");
                            }
                          }}
                          className={`w-full py-2.5 font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ${
                            isAiRevealed
                              ? "bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-300"
                              : "bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-cyan-950"
                          }`}
                        >
                          {isAiRevealed ? "Session Revoked &bull; Reset Required" : studentProgress?.ganAttempted ? "Reattempt Lab 1" : "Start Lab 1"} <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Lab 2: VAE */}
                    <div className={`bg-slate-900/80 border rounded-3xl p-6 flex flex-col justify-between transition-all shadow-xl group ${
                      isAiRevealed ? "border-red-500/50 hover:border-red-400" : "border-slate-800 hover:border-purple-500/50"
                    }`}>
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 font-bold">
                            Unit 1 &amp; 2: VAEs
                          </span>
                          {studentProgress?.vaeAttempted ? (
                            <span className={`flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-lg font-bold border ${
                              isAiRevealed
                                ? "bg-red-950/80 border-red-800 text-red-300"
                                : "bg-emerald-950 border-emerald-800 text-emerald-300"
                            }`}>
                              {isAiRevealed ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 text-red-400" /> Revoked (0/100)
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Attempted
                                </>
                              )}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">
                              Not Attempted
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-white mb-2 group-hover:text-purple-300 transition">
                          2. 3D Latent Space GeoGuessr
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed mb-4">
                          Explore a 3D Three.js space of 25 biological/mecha creatures. Infer the continuous semantic manifold and place the mystery hummingbird drone.
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-slate-800/80">
                        <div className="flex justify-between items-center text-xs font-mono">
                          <span className="text-slate-400">Personal Best:</span>
                          <span className={`text-lg font-bold ${isAiRevealed ? "text-red-400 font-mono" : "text-purple-400"}`}>
                            {isAiRevealed ? 0 : (studentProgress?.vaeScore || 0)} / 100
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-mono text-slate-500">
                          <span>Total Attempts:</span>
                          <span>{studentProgress?.vaeAttempts || 0}</span>
                        </div>
                        <button
                          onClick={() => {
                            if (isAiRevealed) {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            } else {
                              setActiveLab("vae");
                            }
                          }}
                          className={`w-full py-2.5 font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ${
                            isAiRevealed
                              ? "bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-300"
                              : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-950"
                          }`}
                        >
                          {isAiRevealed ? "Session Revoked &bull; Reset Required" : studentProgress?.vaeAttempted ? "Reattempt Lab 2" : "Start Lab 2"} <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Lab 3: LSTM */}
                    <div className={`bg-slate-900/80 border rounded-3xl p-6 flex flex-col justify-between transition-all shadow-xl group ${
                      isAiRevealed ? "border-red-500/50 hover:border-red-400" : "border-slate-800 hover:border-emerald-500/50"
                    }`}>
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                            Unit 2: LSTMs &amp; RNNs
                          </span>
                          {studentProgress?.lstmAttempted ? (
                            <span className={`flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-lg font-bold border ${
                              isAiRevealed
                                ? "bg-red-950/80 border-red-800 text-red-300"
                                : "bg-emerald-950 border-emerald-800 text-emerald-300"
                            }`}>
                              {isAiRevealed ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 text-red-400" /> Revoked (0/100)
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Attempted
                                </>
                              )}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">
                              Not Attempted
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-white mb-2 group-hover:text-emerald-300 transition">
                          3. The Forget Gate Decay Arena
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed mb-4">
                          Encode 15 points into a 450-byte memory. Each prompt turn strips 1 word from prior items. Overflowing the buffer immediately terminates the session!
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-slate-800/80">
                        <div className="flex justify-between items-center text-xs font-mono">
                          <span className="text-slate-400">Personal Best:</span>
                          <span className={`text-lg font-bold ${isAiRevealed ? "text-red-400 font-mono" : "text-emerald-400"}`}>
                            {isAiRevealed ? 0 : (studentProgress?.lstmScore || 0)} / 100
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-mono text-slate-500">
                          <span>Total Attempts:</span>
                          <span>{studentProgress?.lstmAttempts || 0}</span>
                        </div>
                        <button
                          onClick={() => {
                            if (isAiRevealed) {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            } else {
                              setActiveLab("lstm");
                            }
                          }}
                          className={`w-full py-2.5 font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ${
                            isAiRevealed
                              ? "bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-300"
                              : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950"
                          }`}
                        >
                          {isAiRevealed ? "Session Revoked &bull; Reset Required" : studentProgress?.lstmAttempted ? "Reattempt Lab 3" : "Start Lab 3"} <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Active Lab View */
            <div className="space-y-4">
              <button
                onClick={() => {
                  refreshProgress();
                  setActiveLab("hub");
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-300 rounded-xl flex items-center gap-2 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Laboratory Dashboard
              </button>

              {activeLab === "gan" && (
                <Lab1Gan
                  rollNumber={rollNumber}
                  bestScore={studentProgress?.ganScore || 0}
                  attempts={studentProgress?.ganAttempts || 0}
                  onAttemptCompleted={refreshProgress}
                  sessionToken={sessionToken}
                  attestationSeed={attestationSeed}
                  assignment={assignmentData?.gan}
                />
              )}

              {activeLab === "vae" && (
                <Lab2Vae
                  rollNumber={rollNumber}
                  bestScore={studentProgress?.vaeScore || 0}
                  attempts={studentProgress?.vaeAttempts || 0}
                  onAttemptCompleted={refreshProgress}
                  sessionToken={sessionToken}
                  attestationSeed={attestationSeed}
                  studentTarget={assignmentData?.vae}
                />
              )}

              {activeLab === "lstm" && (
                <Lab3Lstm
                  rollNumber={rollNumber}
                  bestScore={studentProgress?.lstmScore || 0}
                  attempts={studentProgress?.lstmAttempts || 0}
                  onAttemptCompleted={refreshProgress}
                  sessionToken={sessionToken}
                  attestationSeed={attestationSeed}
                  dataset={assignmentData?.lstm}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Camera Capture Modal */}
      {isPhotoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <WebcamCapture
            onPhotoConfirmed={(photo, proof, proofToken) => {
              setCapturedPhoto(photo);
              setLivenessProof(proof);
              if (proofToken) setBiometricProofToken(proofToken);
              setIsPhotoModalOpen(false);
            }}
            onCancel={() => setIsPhotoModalOpen(false)}
          />
        </div>
      )}
    </LaptopGuard>
  );
}
