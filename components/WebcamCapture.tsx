"use client";

import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertCircle, ShieldAlert } from "lucide-react";

interface WebcamCaptureProps {
  onPhotoConfirmed: (base64Photo: string) => void;
  onCancel?: () => void;
}

export default function WebcamCapture({ onPhotoConfirmed }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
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

  const handleCapture = () => {
    if (!videoRef.current || !isVideoPlaying) return;
    const video = videoRef.current;

    // Safety guard: ensure video has actual frame dimensions and ready state
    if (video.videoWidth === 0 || video.videoHeight === 0 || video.readyState < 2) {
      setError("Camera feed is still initializing. Please wait a moment.");
      return;
    }

    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Mirror image horizontally for intuitive selfie view
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Verify canvas is not a pure black screen (e.g. shutter closed or black frame)
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let hasLight = false;
        // Sample every 40th pixel to check brightness
        for (let i = 0; i < imgData.data.length; i += 40) {
          if (imgData.data[i] > 18 || imgData.data[i + 1] > 18 || imgData.data[i + 2] > 18) {
            hasLight = true;
            break;
          }
        }
        if (!hasLight) {
          setError("Dark or black frame captured! Please make sure your camera shutter is open and your face is well-lit.");
          return;
        }
      } catch (e) {
        // Continue if pixel check fails on cross-origin
      }

      const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
      setPhoto(dataUrl);
      setError(null);
    }
  };

  const handleRetake = () => {
    setPhoto(null);
    setError(null);
  };

  const handleConfirm = () => {
    if (photo) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      onPhotoConfirmed(photo);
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

        {/* Viewfinder crosshairs */}
        {isVideoPlaying && !photo && (
          <div className="absolute inset-4 border border-cyan-500/30 rounded-xl pointer-events-none flex items-center justify-center">
            <div className="w-3 h-3 border-t-2 border-l-2 border-cyan-400 absolute top-0 left-0" />
            <div className="w-3 h-3 border-t-2 border-r-2 border-cyan-400 absolute top-0 right-0" />
            <div className="w-3 h-3 border-b-2 border-l-2 border-cyan-400 absolute bottom-0 left-0" />
            <div className="w-3 h-3 border-b-2 border-r-2 border-cyan-400 absolute bottom-0 right-0" />
          </div>
        )}
      </div>

      {/* Action Controls - Capture button ONLY renders when camera permission is granted & video is active */}
      <div className="flex gap-3">
        {!photo ? (
          isPermissionGranted && isVideoPlaying ? (
            <button
              type="button"
              onClick={handleCapture}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Capture Verification Photo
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
