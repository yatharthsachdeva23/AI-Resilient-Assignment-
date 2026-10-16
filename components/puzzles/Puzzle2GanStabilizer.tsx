"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, HelpCircle, ChevronDown, ChevronUp, Sparkles, Sliders, Target, Eye } from "lucide-react";

interface Puzzle2Props {
  rollNumber: string;
  params: any;
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle2GanStabilizer({ rollNumber, onSuccess, isCompleted }: Puzzle2Props) {
  const [showAiPrompt, setShowAiPrompt] = useState(false);

  // Latent vector sliders in W-space
  const [w1, setW1] = useState<number>(0); // Target: 30
  const [w2, setW2] = useState<number>(20); // Coupled
  const [w3, setW3] = useState<number>(10); // Coupled

  // Disentanglement coupling model:
  // Pose = 1.0 * w1
  // Lighting = 1.0 * w2 - 0.25 * w1
  // Detail = 1.0 * w3 + 0.35 * w2
  const currentPose = Math.round(1.0 * w1);
  const currentLighting = Math.round(1.0 * w2 - 0.25 * w1);
  const currentDetail = Math.round(1.0 * w3 + 0.35 * w2);

  // Target specifications for student
  const targetPose = 35;
  const targetLighting = 70;
  const targetDetail = 45;

  // Tolerance check (+- 3 units)
  const isPoseOk = Math.abs(currentPose - targetPose) <= 3;
  const isLightingOk = Math.abs(currentLighting - targetLighting) <= 3;
  const isDetailOk = Math.abs(currentDetail - targetDetail) <= 3;
  const allAligned = isPoseOk && isLightingOk && isDetailOk;

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!allAligned) return;
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          puzzleId: "p2",
          payload: {
            currentPose,
            currentLighting,
            currentDetail,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          msg: data.message || "Solved! You successfully decoupled the intermediate W latent space.",
        });
        onSuccess();
      } else {
        setFeedback({
          type: "error",
          msg: data.error || "Attributes not yet aligned! All three feature gauges must be in the green band.",
        });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification request failed." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 uppercase tracking-wider mb-1">
            <span>Unit 3: StyleGAN &amp; Generative Adversarial Networks</span>
            <span>•</span>
            <span>Latent Disentanglement &amp; W-Space Traversal</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Challenge 2: The StyleGAN Latent Disentanglement Lock
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-amber-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* AI Study Prompt Box */}
      <div className="bg-amber-950/40 border border-amber-500/30 rounded-xl p-3.5 mb-6 text-xs">
        <button
          onClick={() => setShowAiPrompt(!showAiPrompt)}
          className="w-full flex items-center justify-between font-mono text-amber-300 font-semibold"
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            💡 Stuck? Copy this Study Prompt into Gemini to understand Latent Disentanglement:
          </span>
          {showAiPrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showAiPrompt && (
          <div className="mt-3 pt-3 border-t border-amber-500/20 text-slate-300 space-y-2 font-sans">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-amber-500/20 font-mono text-[11px] text-amber-200 select-text">
              &quot;In StyleGAN (Generative Adversarial Networks), what is latent space entanglement and how does mapping from Z space to intermediate W space achieve disentanglement? Explain how attribute coupling causes changing one slider (like pose) to accidentally modify another attribute (like lighting or age), and how orthogonal traversal solves this.&quot;
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>How to crack this puzzle:</strong> Move dial $w_1$ to align the Pose first. Notice how it shifts the Lighting dial. Then adjust $w_2$ to compensate for the drift, and finally tune $w_3$ to hit all three targets in the green band simultaneously.
            </p>
          </div>
        )}
      </div>

      {/* Scenario Brief */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-6 text-xs text-slate-300 leading-relaxed">
        <p className="mb-2">
          In naive latent spaces, semantic attributes are <strong>heavily entangled</strong>: adjusting the Pose vector accidentally leaks into the Lighting and Detail channels.
        </p>
        <p className="text-slate-400">
          <strong>Your Mission:</strong> Adjust the three latent dials ($w_1, w_2, w_3$) to match the Target Synthetic Profile. You must isolate the cross-talk and lock all three outputs into the <strong>Green Target Range ($\pm 3$)</strong> at the same time!
        </p>
      </div>

      {/* Target vs Current Gauge Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Pose Attribute */}
        <div className={`p-4 rounded-xl border font-mono transition-all ${
          isPoseOk ? "bg-emerald-950/40 border-emerald-500/70 shadow-lg shadow-emerald-950" : "bg-slate-950 border-slate-800"
        }`}>
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-300">Feature 1: POSE</span>
            <span className={isPoseOk ? "text-emerald-400 font-bold" : "text-slate-400"}>Target: {targetPose}&deg;</span>
          </div>
          <div className="text-2xl font-bold text-white mb-2">{currentPose}&deg;</div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${isPoseOk ? "bg-emerald-400" : "bg-amber-500"}`}
              style={{ width: `${Math.min(100, (currentPose / 60) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 mt-2 block">Driven primarily by w_1</span>
        </div>

        {/* Lighting Attribute */}
        <div className={`p-4 rounded-xl border font-mono transition-all ${
          isLightingOk ? "bg-emerald-950/40 border-emerald-500/70 shadow-lg shadow-emerald-950" : "bg-slate-950 border-slate-800"
        }`}>
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-300">Feature 2: LIGHTING</span>
            <span className={isLightingOk ? "text-emerald-400 font-bold" : "text-slate-400"}>Target: {targetLighting}%</span>
          </div>
          <div className="text-2xl font-bold text-white mb-2">{currentLighting}%</div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${isLightingOk ? "bg-emerald-400" : "bg-cyan-500"}`}
              style={{ width: `${Math.min(100, (currentLighting / 100) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 mt-2 block">Leaked from w_1 (-0.25x) + w_2</span>
        </div>

        {/* Detail Attribute */}
        <div className={`p-4 rounded-xl border font-mono transition-all ${
          isDetailOk ? "bg-emerald-950/40 border-emerald-500/70 shadow-lg shadow-emerald-950" : "bg-slate-950 border-slate-800"
        }`}>
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-300">Feature 3: DETAIL</span>
            <span className={isDetailOk ? "text-emerald-400 font-bold" : "text-slate-400"}>Target: {targetDetail}%</span>
          </div>
          <div className="text-2xl font-bold text-white mb-2">{currentDetail}%</div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${isDetailOk ? "bg-emerald-400" : "bg-purple-500"}`}
              style={{ width: `${Math.min(100, (currentDetail / 100) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 mt-2 block">Coupled from w_2 (+0.35x) + w_3</span>
        </div>
      </div>

      {/* Latent Dials (Interactive Sliders) */}
      <div className="bg-slate-950/70 border border-slate-800 p-5 rounded-xl mb-6 space-y-4">
        <div>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-300">Latent Vector Dial w_1:</span>
            <span className="text-cyan-400 font-bold">{w1}</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={1}
            value={w1}
            disabled={isCompleted}
            onChange={(e) => setW1(parseInt(e.target.value))}
            className="w-full accent-cyan-500 bg-slate-800 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-300">Latent Vector Dial w_2:</span>
            <span className="text-amber-400 font-bold">{w2}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={w2}
            disabled={isCompleted}
            onChange={(e) => setW2(parseInt(e.target.value))}
            className="w-full accent-amber-500 bg-slate-800 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-300">Latent Vector Dial w_3:</span>
            <span className="text-purple-400 font-bold">{w3}</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={1}
            value={w3}
            disabled={isCompleted}
            onChange={(e) => setW3(parseInt(e.target.value))}
            className="w-full accent-purple-500 bg-slate-800 cursor-pointer"
          />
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

      {/* Lock In Button */}
      {!isCompleted && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || !allAligned}
          className={`w-full py-3 rounded-xl font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 ${
            allAligned
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950 cursor-pointer"
              : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
          }`}
        >
          {isSubmitting
            ? "Verifying Latent Alignment..."
            : allAligned
            ? "All Attributes Aligned! Lock Disentanglement"
            : "Adjust Dials Until All 3 Gauges Turn Green"}
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
