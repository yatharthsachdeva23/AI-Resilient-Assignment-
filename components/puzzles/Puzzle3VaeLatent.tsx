"use client";

import React, { useState, useRef, useEffect } from "react";
import { CheckCircle2, Compass, Eye, Sparkles } from "lucide-react";

interface Puzzle3Props {
  rollNumber: string;
  params: {
    mu: number;
    sigma: number;
    epsilon: number;
    expectedZ: number;
  };
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle3VaeLatent({ rollNumber, params, onSuccess, isCompleted }: Puzzle3Props) {
  const [selectedFormula, setSelectedFormula] = useState<string>("");
  const [calculatedZ, setCalculatedZ] = useState<string>("");
  const [latentCoords, setLatentCoords] = useState<{ z1: number; z2: number }>({ z1: 0, z2: 0 });
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Render reconstructed synthetic manifold on canvas as student navigates 2D latent coordinates
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw stylized synthetic reconstructed digit / curve based on (z1, z2)
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const scale = 25;

    ctx.strokeStyle = "#a855f7"; // Purple / VAE theme
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();

    // Parametric curve morphing smoothly through latent space
    const radius = 30 + latentCoords.z1 * 10;
    const morph = latentCoords.z2 * 0.8;

    for (let t = 0; t <= Math.PI * 2; t += 0.1) {
      const r = radius + Math.sin(t * 3 + morph) * 8;
      const x = centerX + r * Math.cos(t) + latentCoords.z1 * scale * 0.3;
      const y = centerY + r * Math.sin(t) + latentCoords.z2 * scale * 0.3;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Glow effect
    ctx.shadowColor = "#c084fc";
    ctx.shadowBlur = 10;
  }, [latentCoords]);

  const handleLatentPlaneMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Map to [-3.0, +3.0] standard normal latent space
    const z1 = parseFloat((((x / rect.width) * 2 - 1) * 3).toFixed(2));
    const z2 = parseFloat((((1 - (y / rect.height) * 2)) * 3).toFixed(2));
    setLatentCoords({ z1, z2 });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          puzzleId: "p3",
          payload: {
            formulaSelected: selectedFormula,
            calculatedZ,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: "success", msg: data.message });
        onSuccess();
      } else {
        setFeedback({ type: "error", msg: data.error || "Incorrect answer. Check the reparameterization formula and calculation." });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification failed." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-purple-400 uppercase tracking-wider mb-1">
            <span>Unit 2: Variational Autoencoders (VAEs)</span>
            <span>•</span>
            <span>Latent Space &amp; Reparameterization Trick</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Puzzle 3: The Latent Manifold &amp; Gradient Flow
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-purple-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* Interactive 2D Latent Explorer Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* 2D Plane navigation */}
        <div className="md:col-span-2">
          <div className="flex justify-between text-xs font-mono text-slate-300 mb-2">
            <span className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-purple-400" />
              2D Gaussian Latent Space z &sim; N(0, I)
            </span>
            <span className="text-purple-300">
              Coordinates: ({latentCoords.z1.toFixed(2)}, {latentCoords.z2.toFixed(2)})
            </span>
          </div>

          <div
            onMouseMove={handleLatentPlaneMove}
            className="w-full h-44 bg-slate-950 border border-slate-800 rounded-xl relative cursor-crosshair overflow-hidden group select-none"
          >
            {/* Grid axes */}
            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-slate-800" />
            <div className="absolute top-2 left-2 text-[10px] font-mono text-slate-600">[-3.0, +3.0]</div>
            <div className="absolute bottom-2 right-2 text-[10px] font-mono text-slate-600">[+3.0, -3.0]</div>

            {/* Target Reticle Indicator */}
            <div
              className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 border-2 border-purple-400 rounded-full pointer-events-none transition-transform duration-75 shadow-lg shadow-purple-900/50 flex items-center justify-center"
              style={{
                left: `${((latentCoords.z1 / 3 + 1) / 2) * 100}%`,
                top: `${((1 - latentCoords.z2 / 3) / 2) * 100}%`,
              }}
            >
              <div className="w-1.5 h-1.5 bg-purple-300 rounded-full" />
            </div>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Move your cursor across the plane to sample continuous latent points and observe the decoder reconstruction.
          </span>
        </div>

        {/* Decoder Preview */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 mb-2">
            <Eye className="w-3 h-3 text-purple-400" />
            Decoder Output x&#770; = p_&theta;(x|z)
          </div>
          <canvas ref={previewCanvasRef} width={140} height={140} className="w-28 h-28 bg-slate-900 rounded-lg border border-slate-800" />
          <span className="text-[10px] font-mono text-purple-300/80 mt-2">Smooth Manifold Morph</span>
        </div>
      </div>

      {/* Part A: Reparameterization Formula Selection */}
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 mb-4">
        <h4 className="text-xs font-semibold text-slate-200 mb-2 font-mono flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-purple-950 border border-purple-500/50 text-purple-300 flex items-center justify-center text-[10px]">
            A
          </span>
          The Reparameterization Trick:
        </h4>
        <p className="text-xs text-slate-400 mb-3">
          Why can&apos;t backpropagation pass through a naive random sampling layer, and which transformation makes the latent vector <span className="font-mono text-purple-300">z</span> differentiable?
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
          {[
            { id: "mu + sigma * epsilon", label: "z = μ + σ ⊙ ε   (where ε ~ N(0, I))" },
            { id: "mu * sigma + epsilon", label: "z = (μ ⊙ σ) + ε" },
            { id: "softmax(mu) + sigma", label: "z = softmax(μ) + σ" },
            { id: "argmax(mu, sigma)", label: "z = argmax(μ, σ)" },
          ].map((opt) => (
            <button
              key={opt.id}
              disabled={isCompleted}
              onClick={() => setSelectedFormula(opt.id)}
              className={`p-2.5 rounded-lg text-left border transition ${
                selectedFormula === opt.id
                  ? "bg-purple-950/60 border-purple-500 text-purple-200 shadow-md shadow-purple-950"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Part B: Numerical Evaluation Seeded by Roll Number */}
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 mb-6">
        <h4 className="text-xs font-semibold text-slate-200 mb-2 font-mono flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-purple-950 border border-purple-500/50 text-purple-300 flex items-center justify-center text-[10px]">
            B
          </span>
          Numerical Latent Value Calculation (Seeded for {rollNumber}):
        </h4>
        <p className="text-xs text-slate-400 mb-3">
          For your encoder output: Mean <span className="font-mono text-cyan-300">&mu; = {params.mu}</span>, Standard Deviation <span className="font-mono text-amber-300">&sigma; = {params.sigma}</span>, and sampled standard noise <span className="font-mono text-purple-300">&epsilon; = {params.epsilon}</span>:
        </p>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-300">Calculate z = &mu; + (&sigma; &times; &epsilon;):</span>
          <input
            type="number"
            step="0.01"
            placeholder="e.g. 2.60"
            value={calculatedZ}
            disabled={isCompleted}
            onChange={(e) => setCalculatedZ(e.target.value)}
            className="w-32 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-purple-400"
          />
        </div>
      </div>

      {/* Feedback & Submit */}
      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-mono mb-4 border ${
            feedback.type === "success"
              ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-300"
              : "bg-red-950/60 border-red-500/60 text-red-300"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {!isCompleted && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || !selectedFormula || !calculatedZ}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider transition disabled:opacity-50 shadow-lg shadow-purple-950 flex items-center justify-center gap-2"
        >
          {isSubmitting ? "Verifying..." : "Submit VAE Latent Solution"}
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
