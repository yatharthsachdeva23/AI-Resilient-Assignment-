"use client";

import React, { useState } from "react";
import { CheckCircle2, Sliders, Info, Sparkles } from "lucide-react";

interface Puzzle1Props {
  rollNumber: string;
  params: {
    kValue: number;
    pThreshold: number;
    vocabPool: Array<{ word: string; baseProb: number }>;
  };
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle1Sampling({ rollNumber, params, onSuccess, isCompleted }: Puzzle1Props) {
  const [selectedK, setSelectedK] = useState<string[]>([]);
  const [selectedP, setSelectedP] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleK = (word: string) => {
    setSelectedK((prev) => (prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]));
  };

  const toggleP = (word: string) => {
    setSelectedP((prev) => (prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]));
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
          puzzleId: "p1",
          payload: {
            selectedTopK: selectedK,
            selectedTopP: selectedP,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: "success", msg: data.message });
        onSuccess();
      } else {
        setFeedback({ type: "error", msg: data.error || "Incorrect selection. Please review your calculation." });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification failed. Check network connection." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <span>Unit 1 &amp; 4: Text Generation</span>
            <span>•</span>
            <span>Sampling &amp; Probability Distributions</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Puzzle 1: The Top-K &amp; Top-P (Nucleus) Filter
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-cyan-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* Context scenario */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 mb-6">
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2 font-mono">
          <Info className="w-4 h-4 text-cyan-400" />
          <span>AUTOREGRESSIVE GENERATION SCENARIO</span>
        </div>
        <p className="text-sm text-slate-200 mb-3 font-mono">
          Prompt: <span className="text-cyan-300 font-semibold">&quot;During neural network optimization, weights are adjusted using stochastic gradient _______&quot;</span>
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">
          The language model computed the raw softmax logits and predicted the following next-word probability distribution (uniquely seeded for Roll No: <span className="text-cyan-400 font-mono">{rollNumber}</span>):
        </p>

        {/* Probability Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {params.vocabPool.map((item) => (
            <div key={item.word} className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-200">&quot;{item.word}&quot;</span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full"
                    style={{ width: `${item.baseProb * 100}%` }}
                  />
                </div>
                <span className="font-mono text-xs text-cyan-400 w-10 text-right">
                  {(item.baseProb * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Part A: Top-K Selection */}
      <div className="mb-6 bg-slate-950/40 border border-slate-800/80 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/50 text-cyan-300 flex items-center justify-center text-xs">
              A
            </span>
            Top-K Filter (K = {params.kValue})
          </h4>
          <span className="text-xs text-slate-400 font-mono">
            Select exactly top {params.kValue} words
          </span>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Top-K sampling restricts the candidate pool to the <span className="text-cyan-300 font-mono font-bold">K</span> highest-probability tokens. Which tokens survive?
        </p>
        <div className="flex flex-wrap gap-2">
          {params.vocabPool.map((item) => {
            const isSelected = selectedK.includes(item.word);
            return (
              <button
                key={item.word}
                disabled={isCompleted}
                onClick={() => toggleK(item.word)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all border ${
                  isSelected
                    ? "bg-cyan-600/30 border-cyan-400 text-cyan-200 shadow-lg shadow-cyan-950"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {item.word} ({item.baseProb.toFixed(2)})
              </button>
            );
          })}
        </div>
      </div>

      {/* Part B: Top-P Selection */}
      <div className="mb-6 bg-slate-950/40 border border-slate-800/80 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-indigo-950 border border-indigo-500/50 text-indigo-300 flex items-center justify-center text-xs">
              B
            </span>
            Top-P (Nucleus) Filter (P = {params.pThreshold.toFixed(2)})
          </h4>
          <span className="text-xs text-slate-400 font-mono">
            Cumulative sum &ge; {(params.pThreshold * 100).toFixed(0)}%
          </span>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Top-P sampling dynamically accumulates candidate tokens in descending order until their cumulative probability mass first reaches or exceeds <span className="text-indigo-300 font-mono font-bold">{params.pThreshold.toFixed(2)}</span>. Select all tokens in the nucleus:
        </p>
        <div className="flex flex-wrap gap-2">
          {params.vocabPool.map((item) => {
            const isSelected = selectedP.includes(item.word);
            return (
              <button
                key={item.word}
                disabled={isCompleted}
                onClick={() => toggleP(item.word)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all border ${
                  isSelected
                    ? "bg-indigo-600/30 border-indigo-400 text-indigo-200 shadow-lg shadow-indigo-950"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {item.word} ({item.baseProb.toFixed(2)})
              </button>
            );
          })}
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
          disabled={isSubmitting || selectedK.length === 0 || selectedP.length === 0}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs uppercase tracking-wider transition disabled:opacity-50 shadow-lg shadow-cyan-950 flex items-center justify-center gap-2"
        >
          {isSubmitting ? "Verifying..." : "Submit Sampling Solution"}
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
