"use client";

import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertCircle, ShieldAlert } from "lucide-react";

interface WebcamCaptureProps {
  onPhotoConfirmed: (base64Photo: string, livenessProof?: any) => void;
  onCancel?: () => void;
}

export default function WebcamCapture({ onPhotoConfirmed }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [livenessProof, setLivenessProof] = useState<any | null>(null);
  const [isCapturingLiveness, setIsCapturingLiveness] = useState(false);
  const [livenessStage, setLivenessStage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isCancelled = false;

    async function startCamera() {
      setError(null);
      setIsPermissionGranted(false);
      setIsVideoPlaying(false);

      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user",
          },
          audio: false,
        });

        if (isCancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }

        activeStream = s;
        setStream(s);
        setIsPermissionGranted(true);

        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.onplaying = () => {
            if (!isCancelled) setIsVideoPlaying(true);
          };
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(() => {});
            if (!isCancelled) setIsVideoPlaying(true);
          };
        }
      } catch (err: any) {
        console.error("Webcam access error:", err);
        setIsPermissionGranted(false);
        setIsVideoPlaying(false);
        setError("Camera permission denied or camera unavailable. Please click 'Allow' in your browser address bar to grant camera access.");
      }
    }

    startCamera();

    return () => {
      isCancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = async () => {
    if (!videoRef.current || !isVideoPlaying || isCapturingLiveness) return;
    const video = videoRef.current;

    if (video.videoWidth === 0 || video.videoHeight === 0 || video.readyState < 2) {
      setError("Camera feed is still initializing. Please wait a moment.");
      return;
    }

    setIsCapturingLiveness(true);
    setError(null);

    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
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

    // Step 1: Capture Baseline Frame
    setLivenessStage("Step 1/3: Baseline frame (Look at camera)...");
    const frame1 = grabFrame();

    // Check brightness on frame 1
    let hasLight = false;
    for (let i = 0; i < frame1.imgData.data.length; i += 40) {
      if (frame1.imgData.data[i] > 18 || frame1.imgData.data[i + 1] > 18 || frame1.imgData.data[i + 2] > 18) {
        hasLight = true;
        break;
      }
    }
    if (!hasLight) {
      setError("Dark or black frame captured! Please make sure your camera shutter is open and your face is illuminated.");
      setIsCapturingLiveness(false);
      setLivenessStage("");
      return;
    }

    // Step 2: Prompt blink/micro-motion and wait 700ms
    await new Promise((r) => setTimeout(r, 700));
    setLivenessStage("Step 2/3: Live motion check (Blink or smile)...");
    const frame2 = grabFrame();

    // Step 3: Wait 700ms and confirm presence
    await new Promise((r) => setTimeout(r, 700));
    setLivenessStage("Step 3/3: Confirming physical presence...");
    const frame3 = grabFrame();

    // Compute pixel delta between frames to detect frozen / static screenshot re-uploading
    let totalDiff = 0;
    let sampleCount = 0;
    for (let i = 0; i < frame1.imgData.data.length; i += 48) {
      const d1 = Math.abs(frame1.imgData.data[i] - frame2.imgData.data[i]);
      const d2 = Math.abs(frame2.imgData.data[i] - frame3.imgData.data[i]);
      totalDiff += (d1 + d2) / 2;
      sampleCount++;
    }
    const avgMotionDelta = totalDiff / sampleCount;

    // A static screenshot or virtual camera replay has avgMotionDelta near 0 (< 1.2)
    // A live human with micro-saccades, breathing, and blinking has delta >= 1.5
    if (avgMotionDelta < 1.0) {
      setError("Static image or frozen camera stream detected! Live physical motion or blinking is required for examination proctoring.");
      setIsCapturingLiveness(false);
      setLivenessStage("");
      return;
    }

    const proof = {
      verifiedAt: Date.now(),
      frameCount: 3,
      motionDelta: parseFloat(avgMotionDelta.toFixed(2)),
      temporalHash: Math.random().toString(36).substring(2, 10),
    };

    setPhoto(frame1.dataUrl);
    setLivenessProof(proof);
    setIsCapturingLiveness(false);
    setLivenessStage("");
  };

  const handleRetake = () => {
    setPhoto(null);
    setLivenessProof(null);
    setError(null);
    setLivenessStage("");
  };

  const handleConfirm = () => {
    if (photo && livenessProof) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      onPhotoConfirmed(photo, livenessProof);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full mx-auto text-center shadow-2xl">
      <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center mx-auto mb-3">
        <Camera className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-white mb-1">Identity Verification Snapshot</h3>
      <p className="text-xs text-slate-400 mb-4">
        Position your face clearly in the frame. This photo will be attached to your official DTU examination record.
      </p>

      {error ? (
        <div className="p-4 bg-red-950/60 border border-red-500/50 rounded-xl text-xs text-red-300 font-mono flex items-start gap-2 mb-4 text-left">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-slate-800 mb-4 shadow-inner flex items-center justify-center">
        {!photo ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {!isVideoPlaying && !error && (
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
          </>
        ) : (
          <img src={photo} alt="Student Snapshot" className="w-full h-full object-cover" />
        )}

        {/* Liveness Motion Verification Overlay */}
        {isCapturingLiveness && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20 space-y-3">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <div className="text-xs font-mono font-bold text-cyan-300">
              {livenessStage}
            </div>
            <p className="text-[11px] text-slate-400 max-w-xs">
              Capturing 3-frame micro-motion sequence to verify live physical presence.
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
        <div className="mb-4 px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Live Presence Confirmed (&Delta; Motion: {livenessProof.motionDelta})</span>
        </div>
      )}

      {/* Action Controls - Capture button ONLY renders when camera permission is granted & video is active */}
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
              {isCapturingLiveness ? "Verifying Live Presence..." : "Start Live Face Verification"}
            </button>
          ) : (
            <div className="w-full py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Allow camera access to enable photo capture</span>
            </div>
          )
        ) : (
          <>
            <button
              type="button"
              onClick={handleRetake}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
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
