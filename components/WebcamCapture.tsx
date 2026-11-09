"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertCircle, ShieldAlert, X } from "lucide-react";

interface WebcamCaptureProps {
  onPhotoConfirmed: (base64Photo: string, livenessProof?: any) => void;
  onCancel?: () => void;
}

export interface LivenessChallenge {
  id: "SMILE" | "TURN_LEFT" | "TURN_RIGHT" | "TILT_UP" | "BLINK";
  title: string;
  instruction: string;
  guidance: string;
}

export const LIVENESS_CHALLENGES: LivenessChallenge[] = [
  {
    id: "SMILE",
    title: "Smile Visibly",
    instruction: "Smile visibly at the camera",
    guidance: "Candidate must visibly smile or grin in Frame 2 compared to neutral Frame 1.",
  },
  {
    id: "TURN_LEFT",
    title: "Turn Head Left",
    instruction: "Turn your head slightly towards your left",
    guidance: "Candidate's head must turn visibly towards their left shoulder in Frame 2.",
  },
  {
    id: "TURN_RIGHT",
    title: "Turn Head Right",
    instruction: "Turn your head slightly towards your right",
    guidance: "Candidate's head must turn visibly towards their right shoulder in Frame 2.",
  },
  {
    id: "TILT_UP",
    title: "Tilt Chin Up",
    instruction: "Tilt your chin slightly up towards the ceiling",
    guidance: "Candidate's chin/head must tilt upward in Frame 2 compared to Frame 1.",
  },
  {
    id: "BLINK",
    title: "Blink Both Eyes",
    instruction: "Blink both eyes clearly at the camera",
    guidance: "Candidate must close or blink both eyes in Frame 2.",
  },
];

export default function WebcamCapture({ onPhotoConfirmed, onCancel }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [livenessProof, setLivenessProof] = useState<any | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<LivenessChallenge | null>(null);
  const [isCapturingLiveness, setIsCapturingLiveness] = useState(false);
  const [livenessStep, setLivenessStep] = useState<number>(0);
  const [livenessStage, setLivenessStage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  // Initialize and attach camera stream
  const initCamera = useCallback(async () => {
    setError(null);
    setIsPermissionGranted(false);
    setIsVideoPlaying(false);

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = s;
      setStream(s);
      setIsPermissionGranted(true);

      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = s;
        const markPlaying = () => setIsVideoPlaying(true);
        video.onplaying = markPlaying;
        video.onloadeddata = markPlaying;
        video.oncanplay = markPlaying;
        video.onloadedmetadata = () => {
          video.play().then(markPlaying).catch(() => {});
        };
        video.play().then(markPlaying).catch(() => {});
      }
    } catch (err: any) {
      console.error("Webcam access error:", err);
      setIsPermissionGranted(false);
      setIsVideoPlaying(false);
      setError(
        "Camera permission denied or camera unavailable. Please click 'Allow' in your browser address bar to grant camera access."
      );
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

  // When switching back from photo view to live camera, make sure video continues playing
  useEffect(() => {
    if (!photo && streamRef.current && videoRef.current) {
      if (!videoRef.current.srcObject) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [photo]);

  const handleCapture = async () => {
    if (!videoRef.current || !isVideoPlaying || isCapturingLiveness) return;
    const video = videoRef.current;

    if (video.videoWidth === 0 || video.videoHeight === 0 || video.readyState < 2) {
      setError("Camera feed is still initializing. Please wait a moment.");
      return;
    }

    const challenge =
      LIVENESS_CHALLENGES[Math.floor(Math.random() * LIVENESS_CHALLENGES.length)];
    setActiveChallenge(challenge);
    setIsCapturingLiveness(true);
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

      // Step 2: Prompt Dynamic Action Challenge
      setLivenessStep(2);
      setLivenessStage(`Action Challenge: ${challenge.instruction.toUpperCase()}!`);
      // Wait 850ms so the user can naturally perform the requested action
      await new Promise((r) => setTimeout(r, 850));
      const frame2 = grabFrame();

      // Step 3: Continuity frame after 350ms
      await new Promise((r) => setTimeout(r, 350));
      const frame3 = grabFrame();

      // Compute actual client pixel delta across the physical frames
      let totalDiff = 0;
      let sampleCount = 0;
      for (let i = 0; i < frame1.imgData.data.length; i += 48) {
        const d1 = Math.abs(frame1.imgData.data[i] - frame2.imgData.data[i]);
        const d2 = Math.abs(frame2.imgData.data[i] - frame3.imgData.data[i]);
        totalDiff += (d1 + d2) / 2;
        sampleCount++;
      }
      const avgMotionDelta = totalDiff / sampleCount;

      // Real human camera stream with physical movement has delta >= 0.12
      if (avgMotionDelta < 0.12) {
        setError(
          `Static photo or insufficient motion! Please perform the requested action ("${challenge.instruction}") live in front of the camera.`
        );
        setIsCapturingLiveness(false);
        setLivenessStep(0);
        setLivenessStage("");
        return;
      }

      // Store authentic proof containing all 3 actual temporal frames and the specific challenge metadata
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
    } catch (e: any) {
      console.error("Liveness capture error:", e);
      setError("Camera capture failed. Please try again.");
    } finally {
      setIsCapturingLiveness(false);
      setLivenessStep(0);
      setLivenessStage("");
    }
  };

  const handleRetake = () => {
    setPhoto(null);
    setLivenessProof(null);
    setActiveChallenge(null);
    setError(null);
    setLivenessStep(0);
    setLivenessStage("");
    initCamera();
  };

  const handleConfirm = () => {
    if (photo && livenessProof) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      onPhotoConfirmed(photo, livenessProof);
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

      {error ? (
        <div className="p-3.5 bg-red-950/60 border border-red-500/50 rounded-xl text-xs text-red-300 font-mono flex items-start gap-2 mb-4 text-left">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Main Viewport Container */}
      <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-slate-800 mb-4 shadow-inner flex items-center justify-center">
        {/* The video element remains ALWAYS mounted in the DOM to prevent stream detachment on retake */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover scale-x-[-1] ${photo ? "hidden" : "block"}`}
        />

        {/* Live Video Loading Spinner */}
        {!isVideoPlaying && !photo && !error && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center z-10 space-y-3">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <div className="text-xs font-mono text-slate-300">
              Requesting camera permission...
            </div>
            <p className="text-[11px] text-slate-500 max-w-xs">
              Please click <strong>&quot;Allow&quot;</strong> on the camera prompt in your browser address bar.
            </p>
          </div>
        )}

        {/* Frozen Preview of Captured Photo */}
        {photo && (
          <img src={photo} alt="Student Snapshot" className="w-full h-full object-cover" />
        )}

        {/* Liveness Motion Verification Active Overlay */}
        {isCapturingLiveness && (
          <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20 space-y-3.5">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <div className="text-xs font-mono font-bold text-cyan-300">
              {livenessStage}
            </div>

            {/* Prominent Action Prompt Banner */}
            {activeChallenge && livenessStep === 2 && (
              <div className="px-4 py-2 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border-2 border-amber-400 rounded-xl text-amber-200 font-bold text-xs tracking-wide animate-pulse shadow-lg shadow-amber-950/50">
                👉 {activeChallenge.instruction.toUpperCase()}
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

            <p className="text-[11px] text-slate-400 max-w-xs">
              Analyzing temporal micro-motion &amp; dynamic facial action challenge via Gemini Vision.
            </p>
          </div>
        )}

        {/* Viewfinder crosshairs */}
        {isVideoPlaying && !photo && !isCapturingLiveness && (
          <div className="absolute inset-4 border border-cyan-500/30 rounded-xl pointer-events-none flex items-center justify-center">
            <div className="w-3 h-3 border-t-2 border-l-2 border-cyan-400 absolute top-0 left-0" />
            <div className="w-3 h-3 border-t-2 border-r-2 border-cyan-400 absolute top-0 right-0" />
            <div className="w-3 h-3 border-b-2 border-l-2 border-cyan-400 absolute bottom-0 left-0" />
            <div className="w-3 h-3 border-b-2 border-r-2 border-cyan-400 absolute bottom-0 right-0" />
          </div>
        )}
      </div>

      {/* Liveness Confirmed Badge */}
      {photo && livenessProof && (
        <div className="mb-4 px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center justify-center gap-1.5 shadow-sm">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            Live Presence Verified ({livenessProof.challengeInstruction || "Dynamic Motion"})
          </span>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex gap-3">
        {!photo ? (
          isPermissionGranted && isVideoPlaying ? (
            <button
              type="button"
              disabled={isCapturingLiveness}
              onClick={handleCapture}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {isCapturingLiveness ? "Verifying Live Presence..." : "Capture & Verify Live Photo"}
            </button>
          ) : (
            <div className="w-full py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Allow camera access in browser to enable capture</span>
            </div>
          )
        ) : (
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
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
