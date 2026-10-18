"use client";

import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";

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

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    async function startCamera() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        activeStream = s;
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err: any) {
        console.error("Webcam access error:", err);
        setError("Camera permission denied or camera unavailable. Please allow camera access on your laptop.");
      }
    }
    startCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Mirror image horizontally for intuitive selfie view
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
      setPhoto(dataUrl);
    }
  };

  const handleRetake = () => {
    setPhoto(null);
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
      ) : (
        <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-slate-800 mb-4 shadow-inner flex items-center justify-center">
          {!photo ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <img src={photo} alt="Student Snapshot" className="w-full h-full object-cover" />
          )}

          {/* Viewfinder crosshairs */}
          <div className="absolute inset-4 border border-cyan-500/30 rounded-xl pointer-events-none flex items-center justify-center">
            <div className="w-3 h-3 border-t-2 border-l-2 border-cyan-400 absolute top-0 left-0" />
            <div className="w-3 h-3 border-t-2 border-r-2 border-cyan-400 absolute top-0 right-0" />
            <div className="w-3 h-3 border-b-2 border-l-2 border-cyan-400 absolute bottom-0 left-0" />
            <div className="w-3 h-3 border-b-2 border-r-2 border-cyan-400 absolute bottom-0 right-0" />
          </div>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex gap-3">
        {!photo ? (
          <button
            onClick={handleCapture}
            disabled={!!error}
            className="w-full py-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950 cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            Capture Verification Photo
          </button>
        ) : (
          <>
            <button
              onClick={handleRetake}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retake Photo
            </button>
            <button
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
