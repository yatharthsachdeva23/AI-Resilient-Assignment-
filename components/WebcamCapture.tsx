"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertCircle, ShieldAlert, X, UserCheck } from "lucide-react";

interface WebcamCaptureProps {
  onPhotoConfirmed: (base64Photo: string, livenessProof?: any, proofToken?: string) => void;
  onCancel?: () => void;
}

export interface LivenessChallenge {
  id: "SMILE" | "TURN_LEFT" | "TURN_RIGHT" | "TILT_UP" | "BLINK";
  title: string;
  instruction: string;
  guidance: string;
  emoji: string;
}

export const LIVENESS_CHALLENGES: LivenessChallenge[] = [
  {
    id: "SMILE",
    title: "Smile Visibly",
    instruction: "Smile visibly at the camera",
    guidance: "Candidate must visibly smile or grin in Frame 2 compared to neutral Frame 1.",
    emoji: "😊",
  },
  {
    id: "TURN_LEFT",
    title: "Turn Head Left",
    instruction: "Turn your head slightly towards your left",
    guidance: "Candidate's head must turn visibly towards their left shoulder in Frame 2.",
    emoji: "👈",
  },
  {
    id: "TURN_RIGHT",
    title: "Turn Head Right",
    instruction: "Turn your head slightly towards your right",
    guidance: "Candidate's head must turn visibly towards their right shoulder in Frame 2.",
    emoji: "👉",
  },
  {
    id: "TILT_UP",
    title: "Tilt Chin Up",
    instruction: "Tilt your chin slightly up towards the ceiling",
    guidance: "Candidate's chin/head must tilt upward in Frame 2 compared to Frame 1.",
    emoji: "👆",
  },
  {
    id: "BLINK",
    title: "Blink Both Eyes",
    instruction: "Blink both eyes clearly at the camera",
    guidance: "Candidate must close or blink both eyes in Frame 2.",
    emoji: "😉",
  },
];

type CameraStatus = "requesting" | "initializing" | "ready" | "denied" | "busy";

export default function WebcamCapture({ onPhotoConfirmed, onCancel }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("requesting");
  const [photo, setPhoto] = useState<string | null>(null);
  const [livenessProof, setLivenessProof] = useState<any | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<LivenessChallenge | null>(null);
  const [isCapturingLiveness, setIsCapturingLiveness] = useState(false);
  const [livenessStep, setLivenessStep] = useState<number>(0);
  const [livenessStage, setLivenessStage] = useState<string>("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Strict server-side biometric verification state
  const [isVerifyingBiometrics, setIsVerifyingBiometrics] = useState(false);
  const [biometricResult, setBiometricResult] = useState<{
    valid: boolean;
    isHuman?: boolean;
    error?: string;
    proofToken?: string;
  } | null>(null);

  // Initialize and attach camera stream
  const initCamera = useCallback(async () => {
    setError(null);
    setCameraStatus("requesting");

    // Check if current stream is still active
    if (
      streamRef.current &&
      streamRef.current.active &&
      streamRef.current.getVideoTracks().some((t) => t.readyState === "live")
    ) {
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = streamRef.current;
        video.play().catch(() => {});
        setCameraStatus("ready");
        return;
      }
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      let s: MediaStream;
      try {
        // First try standard 640x480 constraints
        s = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640, min: 320 },
            height: { ideal: 480, min: 240 },
            facingMode: "user",
          },
          audio: false,
        });
      } catch {
        // Fallback to unconstrained video if resolution negotiation stalls
        s = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = s;
      setCameraStatus("initializing");

      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = s;
        video.setAttribute("autoplay", "");
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");

        const markReady = () => setCameraStatus("ready");
        video.onplaying = markReady;
        video.onloadeddata = markReady;
        video.oncanplay = markReady;
        video.onloadedmetadata = () => {
          video.play().then(markReady).catch(() => {});
        };
        video.play().then(markReady).catch(() => {});

        if (video.readyState >= 2) {
          setCameraStatus("ready");
        }
      }
    } catch (err: any) {
      console.error("Webcam access error:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraStatus("denied");
        setError(
          "Camera permission was denied. Please click the camera/lock icon in your browser address bar, set Camera to 'Allow', and click 'Retry Camera'."
        );
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        setCameraStatus("busy");
        setError(
          "Camera hardware is currently in use by another tab or restarting. Please close other applications using your webcam and click 'Retry Camera'."
        );
      } else {
        setCameraStatus("busy");
        setError("Unable to connect to camera. Please click 'Retry Camera'.");
      }
    }
  }, []);

  useEffect(() => {
    initCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [initCamera]);

  // When switching back from photo view to live camera
  useEffect(() => {
    if (!photo && streamRef.current && videoRef.current) {
      if (!videoRef.current.srcObject) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().then(() => setCameraStatus("ready")).catch(() => {});
    }
  }, [photo]);

  const handleCapture = async () => {
    if (!videoRef.current || cameraStatus !== "ready" || isCapturingLiveness || isVerifyingBiometrics) return;
    const video = videoRef.current;

    if (video.videoWidth === 0 || video.videoHeight === 0 || video.readyState < 2) {
      setError("Camera feed is still initializing. Please wait a moment.");
      return;
    }

    const challenge =
      LIVENESS_CHALLENGES[Math.floor(Math.random() * LIVENESS_CHALLENGES.length)];
    setActiveChallenge(challenge);
    setIsCapturingLiveness(true);
    setBiometricResult(null);
    setError(null);

    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      setIsCapturingLiveness(false);
      return;
    }

    // Helper to grab a mirrored video frame
    const grabFrame = (): { dataUrl: string; imgData: ImageData } => {
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      return {
        dataUrl: canvas.toDataURL("image/jpeg", 0.85),
        imgData: ctx.getImageData(0, 0, canvas.width, canvas.height),
      };
    };

    try {
      // Step 1: Capture Baseline Neutral Frame
      setLivenessStep(1);
      setLivenessStage("Step 1/2: Neutral baseline — look straight at camera...");
      await new Promise((r) => setTimeout(r, 450));
      const frame1 = grabFrame();

      // Check brightness on frame 1
      let hasLight = false;
      for (let i = 0; i < frame1.imgData.data.length; i += 40) {
        if (
          frame1.imgData.data[i] > 18 ||
          frame1.imgData.data[i + 1] > 18 ||
          frame1.imgData.data[i + 2] > 18
        ) {
          hasLight = true;
          break;
        }
      }
      if (!hasLight) {
        setError(
          "Dark or black frame captured! Please make sure your camera shutter is open and your face is illuminated."
        );
        setIsCapturingLiveness(false);
        setLivenessStep(0);
        setLivenessStage("");
        return;
      }

      // Step 2: Prompt Dynamic Action Challenge with full 3-Second Active Countdown
      setLivenessStep(2);
      setLivenessStage(`Action Challenge: ${challenge.instruction}`);

      // 3-second visual countdown for the candidate to perform the requested motion
      setCountdown(3);
      await new Promise((r) => setTimeout(r, 1000));
      setCountdown(2);
      await new Promise((r) => setTimeout(r, 1000));
      setCountdown(1);
      await new Promise((r) => setTimeout(r, 1000));
      setCountdown(null);

      // Capture Frame 2 at the conclusion of the 3-second action window
      const frame2 = grabFrame();

      // Step 3: Continuity frame after 350ms
      await new Promise((r) => setTimeout(r, 350));
      const frame3 = grabFrame();

      // Compute client pixel delta across the physical frames
      let totalDiff = 0;
      let sampleCount = 0;
      for (let i = 0; i < frame1.imgData.data.length; i += 48) {
        const d1 = Math.abs(frame1.imgData.data[i] - frame2.imgData.data[i]);
        const d2 = Math.abs(frame2.imgData.data[i] - frame3.imgData.data[i]);
        totalDiff += (d1 + d2) / 2;
        sampleCount++;
      }
      const avgMotionDelta = totalDiff / sampleCount;

      // Authentic proof containing all 3 temporal frames and the challenge metadata
      const proof = {
        verifiedAt: Date.now(),
        frameCount: 3,
        challengeAction: challenge.id,
        challengeInstruction: challenge.instruction,
        challengePromptGuidance: challenge.guidance,
        motionDelta: parseFloat(avgMotionDelta.toFixed(2)),
        frames: [frame1.dataUrl, frame2.dataUrl, frame3.dataUrl],
      };

      setPhoto(frame1.dataUrl);
      setLivenessProof(proof);
      setIsCapturingLiveness(false);
      setLivenessStep(0);
      setLivenessStage("");

      // IMMEDIATELY VERIFY VIA SERVER & GEMINI VISION VLM
      setIsVerifyingBiometrics(true);
      setError(null);

      try {
        const verifyRes = await fetch("/api/verify-face", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            photoBase64: frame1.dataUrl,
            livenessProof: proof,
          }),
        });

        const verifyData = await verifyRes.json();
        setIsVerifyingBiometrics(false);

        if (!verifyData.valid) {
          // IMMEDIATE REJECTION: No false positive confirmation!
          setBiometricResult({
            valid: false,
            isHuman: verifyData.isHuman,
            error: verifyData.error || "Webcam verification failed: No human face detected.",
          });
          setError(
            verifyData.error ||
              "Webcam verification failed: No live human candidate detected. Please position your face clearly in the camera frame."
          );
        } else {
          // STRICT SUCCESS: Confirmed genuine human presence and challenge execution
          setBiometricResult({
            valid: true,
            isHuman: true,
            proofToken: verifyData.proofToken,
          });
          setError(null);
        }
      } catch (err: any) {
        console.error("Verification endpoint error:", err);
        setIsVerifyingBiometrics(false);
        setBiometricResult({
          valid: false,
          error: "Network error during biometric verification. Please retake photo.",
        });
        setError("Network error during biometric verification. Please click 'Retake Photo'.");
      }
    } catch (e: any) {
      console.error("Liveness capture error:", e);
      setIsCapturingLiveness(false);
      setIsVerifyingBiometrics(false);
      setError("Camera capture failed. Please try again.");
    }
  };

  const handleRetake = () => {
    setPhoto(null);
    setLivenessProof(null);
    setActiveChallenge(null);
    setError(null);
    setLivenessStep(0);
    setLivenessStage("");
    setCountdown(null);
    setBiometricResult(null);
    setIsVerifyingBiometrics(false);

    // Reuse existing stream if still active
    if (
      streamRef.current &&
      streamRef.current.active &&
      streamRef.current.getVideoTracks().some((t) => t.readyState === "live")
    ) {
      if (videoRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().then(() => setCameraStatus("ready")).catch(() => {});
      }
    } else {
      initCamera();
    }
  };

  const handleConfirm = () => {
    if (photo && livenessProof && biometricResult?.valid) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      onPhotoConfirmed(photo, livenessProof, biometricResult.proofToken);
    }
  };

  const handleClose = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (onCancel) onCancel();
  };

  return (
    <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full mx-auto text-center shadow-2xl">
      {/* Optional Cancel/Close Button */}
      {onCancel && (
        <button
          onClick={handleClose}
          type="button"
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          title="Close camera modal"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center mx-auto mb-3">
        <Camera className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-white mb-1">Identity Verification Snapshot</h3>
      <p className="text-xs text-slate-400 mb-4">
        Position your face clearly in the frame. This photo will be attached to your official DTU examination record.
      </p>

      {/* Prominent Error Notice */}
      {error ? (
        <div className="p-3.5 bg-red-950/80 border border-red-500/60 rounded-xl text-xs text-red-200 font-mono flex items-start gap-2.5 mb-4 text-left shadow-lg">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <strong className="block text-red-300 font-semibold uppercase text-[11px] tracking-wide">
              {biometricResult && !biometricResult.valid ? "Biometric Verification Rejected" : "Camera Alert"}
            </strong>
            <span className="leading-relaxed">{error}</span>
          </div>
        </div>
      ) : null}

      {/* Main Viewport Container */}
      <div
        className={`relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border mb-4 shadow-inner flex items-center justify-center transition-all ${
          biometricResult?.valid
            ? "border-emerald-500/70 ring-2 ring-emerald-500/30"
            : biometricResult && !biometricResult.valid
            ? "border-red-500/80 ring-2 ring-red-500/30"
            : "border-slate-800"
        }`}
      >
        {/* The video element remains ALWAYS mounted in the DOM to prevent stream detachment */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover scale-x-[-1] ${photo ? "hidden" : "block"}`}
        />

        {/* Live Video Loading Spinner (Fast & Informative) */}
        {cameraStatus !== "ready" && !photo && !error && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center z-10 space-y-3">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <div className="text-xs font-mono font-medium text-slate-300">
              {cameraStatus === "requesting"
                ? "Connecting to camera..."
                : "Starting live camera stream..."}
            </div>
            <p className="text-[11px] text-slate-500 max-w-xs">
              If prompted by your browser, please click <strong>&quot;Allow&quot;</strong> in the address bar.
            </p>
          </div>
        )}

        {/* Frozen Preview of Captured Photo */}
        {photo && (
          <img src={photo} alt="Student Snapshot" className="w-full h-full object-cover" />
        )}

        {/* Biometric Analysis in Progress Overlay */}
        {isVerifyingBiometrics && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-30 space-y-3">
            <RefreshCw className="w-9 h-9 text-cyan-400 animate-spin" />
            <div className="text-sm font-mono font-bold text-cyan-300">
              Verifying Biometric Presence...
            </div>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              AI Proctor is validating live human face presence &amp; dynamic action response.
            </p>
          </div>
        )}

        {/* Liveness Motion Verification Active Overlay with 3-Second Action Countdown */}
        {isCapturingLiveness && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-20 space-y-3">
            {livenessStep === 1 && (
              <div className="flex flex-col items-center space-y-2 animate-in fade-in">
                <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
                <div className="text-xs font-mono font-bold text-cyan-300">
                  Step 1/2: Look straight at the camera
                </div>
                <p className="text-[11px] text-slate-300">Capturing baseline neutral expression...</p>
              </div>
            )}

            {activeChallenge && livenessStep === 2 && (
              <div className="flex flex-col items-center justify-center space-y-2.5 animate-in zoom-in-95 duration-200">
                <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500/30 via-orange-500/30 to-amber-500/30 border-2 border-amber-400 rounded-2xl text-amber-200 font-black text-xs sm:text-sm tracking-wide shadow-xl shadow-amber-950/60 max-w-xs animate-pulse flex items-center justify-center gap-2">
                  <span className="text-xl sm:text-2xl shrink-0">{activeChallenge.emoji}</span>
                  <span>{activeChallenge.instruction.toUpperCase()}</span>
                </div>

                {countdown !== null ? (
                  <div className="w-16 h-16 rounded-full bg-amber-500/25 border-4 border-amber-400 text-amber-300 flex items-center justify-center text-3xl font-black shadow-2xl scale-110 transition-transform">
                    {countdown}
                  </div>
                ) : (
                  <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin my-4" />
                )}

                <div className="text-xs font-mono font-semibold text-amber-300">
                  {countdown !== null
                    ? `Perform action now! Capturing in ${countdown}s...`
                    : "Capturing action response frame..."}
                </div>
              </div>
            )}

            {/* Step Indicators */}
            <div className="flex items-center gap-2 pt-1">
              {[1, 2].map((step) => (
                <div
                  key={step}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                    livenessStep >= step
                      ? "bg-cyan-400 ring-2 ring-cyan-500/50 scale-110"
                      : "bg-slate-700"
                  }`}
                />
              ))}
            </div>

            <p className="text-[10px] text-slate-400 max-w-xs">
              AI Proctor is analyzing dynamic biometric response via Gemini Vision.
            </p>
          </div>
        )}

        {/* Viewfinder crosshairs */}
        {cameraStatus === "ready" && !photo && !isCapturingLiveness && (
          <div className="absolute inset-4 border border-cyan-500/30 rounded-xl pointer-events-none flex items-center justify-center">
            <div className="w-3 h-3 border-t-2 border-l-2 border-cyan-400 absolute top-0 left-0" />
            <div className="w-3 h-3 border-t-2 border-r-2 border-cyan-400 absolute top-0 right-0" />
            <div className="w-3 h-3 border-b-2 border-l-2 border-cyan-400 absolute bottom-0 left-0" />
            <div className="w-3 h-3 border-b-2 border-r-2 border-cyan-400 absolute bottom-0 right-0" />
          </div>
        )}
      </div>

      {/* Verified Human Presence Badge (ONLY SHOWN WHEN STRICTLY VERIFIED) */}
      {photo && biometricResult?.valid && (
        <div className="mb-4 px-3.5 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-xs font-mono flex items-center justify-center gap-2 shadow-md">
          <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Identity Verified: Human Presence Confirmed ({activeChallenge?.emoji ? `${activeChallenge.emoji} ` : ""}{activeChallenge?.instruction || "Live Presence"})
          </span>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex gap-3">
        {!photo ? (
          cameraStatus === "ready" ? (
            <button
              type="button"
              disabled={isCapturingLiveness}
              onClick={handleCapture}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {isCapturingLiveness ? "Verifying Live Presence..." : "Capture & Verify Live Photo"}
            </button>
          ) : cameraStatus === "denied" || cameraStatus === "busy" ? (
            <button
              type="button"
              onClick={initCamera}
              className="w-full py-3 bg-red-950/80 hover:bg-red-900 border border-red-500/50 rounded-xl text-xs font-mono text-red-200 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-red-400" />
              <span>Retry Camera Connection</span>
            </button>
          ) : (
            <div className="w-full py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>Initializing camera stream...</span>
            </div>
          )
        ) : (
          /* When photo is taken */
          biometricResult?.valid ? (
            /* VERIFIED: User can now confirm */
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retake Photo
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm &amp; Proceed
              </button>
            </>
          ) : (
            /* REJECTED / UNVERIFIED: Strictly block proceeding, show only Retake button */
            <button
              type="button"
              disabled={isVerifyingBiometrics}
              onClick={handleRetake}
              className="w-full py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-red-950 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              {isVerifyingBiometrics ? "Verifying..." : "Retake Photo (Face Visible Required)"}
            </button>
          )
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
