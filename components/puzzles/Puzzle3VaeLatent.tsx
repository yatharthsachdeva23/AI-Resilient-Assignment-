"use client";

import React, { useState, useEffect, useRef } from "react";
import { CheckCircle2, HelpCircle, ChevronDown, ChevronUp, Sparkles, Play, RotateCcw, Layers } from "lucide-react";

interface Puzzle3Props {
  rollNumber: string;
  params: any;
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle3VaeLatent({ rollNumber, onSuccess, isCompleted }: Puzzle3Props) {
  const [showAiPrompt, setShowAiPrompt] = useState(false);

  // Regularizer toggles
  const [useMinibatch, setUseMinibatch] = useState<boolean>(false);
  const [useWganGp, setUseWganGp] = useState<boolean>(false);
  const [useHistoricalAvg, setUseHistoricalAvg] = useState<boolean>(false);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [coveragePercent, setCoveragePercent] = useState<number>(16); // Initial: Only 1 of 6 modes covered
  const [step, setStep] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 6 Target Modes in 2D space (hexagon layout)
  const modes = [
    { x: 120, y: 70, label: "Mode 0", count: 50 },
    { x: 200, y: 70, label: "Mode 1", count: 2 },
    { x: 240, y: 140, label: "Mode 2", count: 0 },
    { x: 200, y: 210, label: "Mode 3", count: 0 },
    { x: 120, y: 210, label: "Mode 4", count: 0 },
    { x: 80, y: 140, label: "Mode 5", count: 0 },
  ];

  // Draw 2D distribution on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw 6 target mode circles
    modes.forEach((m, idx) => {
      ctx.beginPath();
      ctx.arc(m.x, m.y, 24, 0, Math.PI * 2);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Density fill based on coverage
      const hasCoverage = coveragePercent >= (idx + 1) * 16;
      ctx.fillStyle = hasCoverage ? "rgba(16, 185, 129, 0.2)" : "rgba(30, 41, 59, 0.4)";
      ctx.fill();

      ctx.fillStyle = hasCoverage ? "#34d399" : "#64748b";
      ctx.font = "10px monospace";
      ctx.fillText(m.label, m.x - 18, m.y + 4);
    });

    // Draw generated samples (particles)
    ctx.fillStyle = coveragePercent > 90 ? "#10b981" : "#f59e0b";
    const totalParticles = 60;
    for (let i = 0; i < totalParticles; i++) {
      let targetModeIndex = 0;
      if (coveragePercent > 90) {
        targetModeIndex = i % 6;
      } else if (coveragePercent > 50) {
        targetModeIndex = i % 3;
      } else {
        targetModeIndex = 0; // Collapsed!
      }

      const m = modes[targetModeIndex];
      const jitterX = (Math.random() - 0.5) * 20;
      const jitterY = (Math.random() - 0.5) * 20;

      ctx.beginPath();
      ctx.arc(m.x + jitterX, m.y + jitterY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [coveragePercent, step]);

  // Simulation loop
  useEffect(() => {
    let interval: any = null;
    if (isRunning && !isCompleted) {
      interval = setInterval(() => {
        setStep((s) => s + 1);

        // Required combination to recover from mode collapse:
        // Minibatch Discrimination (forces intra-batch diversity) + WGAN-GP (stabilizes critic gradients)
        const isOptimal = useMinibatch && useWganGp;

        setCoveragePercent((prev) => {
          if (isOptimal) {
            const next = Math.min(100, prev + 15);
            if (next === 100) {
              setIsRunning(false);
              verifySolution();
            }
            return next;
          } else if (useMinibatch || useWganGp) {
            return Math.min(50, prev + 5); // Partial recovery
          } else {
            return Math.max(16, prev - 5); // Remains collapsed in Mode 0
          }
        });
      }, 600);
    }
    return () => clearInterval(interval);
  }, [isRunning, useMinibatch, useWganGp, isCompleted]);

  const verifySolution = async () => {
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          puzzleId: "p3",
          payload: {
            coveragePercent,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          msg: data.message || "Solved! You cured Mode Collapse across all 6 modes.",
        });
        onSuccess();
      } else {
        setFeedback({
          type: "error",
          msg: data.error || "Mode Collapse not yet resolved. Achieve 100% coverage before validating.",
        });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification request failed." });
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setCoveragePercent(16);
    setStep(0);
    setFeedback(null);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-purple-400 uppercase tracking-wider mb-1">
            <span>Unit 3: Generative Adversarial Networks (GANs)</span>
            <span>•</span>
            <span>Mode Collapse &amp; WGAN Gradient Penalty</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Challenge 3: The Multi-Modal Mode Collapse Sandbox
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-purple-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* AI Study Prompt Box */}
      <div className="bg-purple-950/40 border border-purple-500/30 rounded-xl p-3.5 mb-6 text-xs">
        <button
          onClick={() => setShowAiPrompt(!showAiPrompt)}
          className="w-full flex items-center justify-between font-mono text-purple-300 font-semibold"
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-purple-400" />
            💡 Stuck? Copy this Study Prompt into Gemini to learn Mode Collapse:
          </span>
          {showAiPrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showAiPrompt && (
          <div className="mt-3 pt-3 border-t border-purple-500/20 text-slate-300 space-y-2 font-sans">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-purple-500/20 font-mono text-[11px] text-purple-200 select-text">
              &quot;Why do Generative Adversarial Networks (GANs) suffer from Mode Collapse when learning multi-modal data distributions (e.g. mixture of Gaussians or MNIST digits 0-9)? How do Minibatch Discrimination and Wasserstein GAN with Gradient Penalty (WGAN-GP) mathematically penalize sample uniformity and force the generator to cover all modes?&quot;
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>How to crack this puzzle:</strong> Activate the regularization techniques that force cross-batch diversity and gradient stability, then press &quot;Run GAN Optimization Steps&quot; to watch the particles spread to all 6 modes.
            </p>
          </div>
        )}
      </div>

      {/* Scenario Brief */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-6 text-xs text-slate-300 leading-relaxed">
        <p className="mb-2">
          The dataset consists of <strong>6 distinct modes</strong> (a 2D mixture of Gaussians). Currently, the Generator is suffering from catastrophic <strong>Mode Collapse</strong>: it outputs all 60 samples onto Mode 0 because the Discriminator failed to penalize sample uniformity.
        </p>
        <p className="text-slate-400">
          <strong>Your Mission:</strong> Configure the architectural regularizers in the toolbox below to overcome the Discriminator&apos;s vanishing gradients and force the Generator to achieve <strong>100% Mode Coverage</strong> across all 6 clusters.
        </p>
      </div>

      {/* 2D Canvas & Coverage Meter */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Canvas */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
          <div className="text-[11px] font-mono text-slate-400 mb-2 w-full flex justify-between">
            <span>2D Multi-Modal Feature Space</span>
            <span className={coveragePercent > 90 ? "text-emerald-400 font-bold" : "text-amber-400"}>
              {coveragePercent > 90 ? "Healthy Multi-Modal Distribution" : "Severe Mode Collapse Detected"}
            </span>
          </div>
          <canvas ref={canvasRef} width={320} height={260} className="w-full max-w-[320px] h-60 bg-slate-900/60 rounded-lg border border-slate-800" />
        </div>

        {/* Regularizer Toolbox */}
        <div className="space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-semibold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              GAN Regularization Toolbox:
            </h4>

            {/* Minibatch Discrimination */}
            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/70 cursor-pointer hover:border-slate-700 transition">
              <input
                type="checkbox"
                checked={useMinibatch}
                disabled={isCompleted || isRunning}
                onChange={(e) => setUseMinibatch(e.target.checked)}
                className="accent-purple-500 mt-0.5 rounded"
              />
              <div>
                <div className="text-xs font-mono font-semibold text-slate-200">Minibatch Discrimination</div>
                <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  Allows discriminator to look at multiple samples in parallel and penalize outputs that are too close to each other.
                </div>
              </div>
            </label>

            {/* WGAN-GP */}
            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/70 cursor-pointer hover:border-slate-700 transition">
              <input
                type="checkbox"
                checked={useWganGp}
                disabled={isCompleted || isRunning}
                onChange={(e) => setUseWganGp(e.target.checked)}
                className="accent-purple-500 mt-0.5 rounded"
              />
              <div>
                <div className="text-xs font-mono font-semibold text-slate-200">Wasserstein Gradient Penalty (WGAN-GP)</div>
                <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  Enforces 1-Lipschitz continuity to ensure informative gradients everywhere in the latent manifold.
                </div>
              </div>
            </label>

            {/* Historical Averaging */}
            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/70 cursor-pointer hover:border-slate-700 transition">
              <input
                type="checkbox"
                checked={useHistoricalAvg}
                disabled={isCompleted || isRunning}
                onChange={(e) => setUseHistoricalAvg(e.target.checked)}
                className="accent-purple-500 mt-0.5 rounded"
              />
              <div>
                <div className="text-xs font-mono font-semibold text-slate-200">Historical Parameter Averaging</div>
                <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  Dampens oscillatory cycles around equilibrium points.
                </div>
              </div>
            </label>
          </div>

          {/* Mode Coverage Bar */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs">
            <div className="flex justify-between mb-1.5">
              <span className="text-slate-400">Mode Diversity Coverage:</span>
              <span className={`font-bold ${coveragePercent >= 100 ? "text-emerald-400" : "text-amber-400"}`}>
                {coveragePercent}% / 100%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  coveragePercent >= 100 ? "bg-emerald-400" : "bg-amber-400"
                }`}
                style={{ width: `${coveragePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-mono mb-4 border ${
            feedback.type === "success"
              ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-300"
              : "bg-red-950/60 border-red-500/60 text-red-300"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Action Controls */}
      {!isCompleted && (
        <div className="space-y-3">
          <div className="flex gap-3">
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`flex-1 py-3 rounded-xl font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 ${
                isRunning
                  ? "bg-amber-600/30 border border-amber-500 text-amber-200 hover:bg-amber-600/40"
                  : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-950"
              }`}
            >
              <Play className="w-4 h-4" />
              {isRunning ? "Pause Simulation" : "Run GAN Optimization Steps"}
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <button
            onClick={verifySolution}
            disabled={coveragePercent < 100}
            className={`w-full py-3 rounded-xl font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 ${
              coveragePercent >= 100
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950 cursor-pointer"
                : "bg-slate-800/60 text-slate-500 border border-slate-800 cursor-not-allowed"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {coveragePercent >= 100 ? "Validate 100% Mode Coverage Solution" : "Reach 100% Coverage to Unlock Validation"}
          </button>
        </div>
      )}
    </div>
  );
}
