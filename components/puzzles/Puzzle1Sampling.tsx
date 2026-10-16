"use client";

import React, { useState } from "react";
import { CheckCircle2, GitBranch, HelpCircle, ChevronDown, ChevronUp, Sparkles, AlertCircle } from "lucide-react";

interface Puzzle1Props {
  rollNumber: string;
  params: any;
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle1Sampling({ rollNumber, onSuccess, isCompleted }: Puzzle1Props) {
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Autoregressive Generation Tree for Beam Search (B = 2)
  // Clean raw step probabilities without giveaways or pre-computed totals!
  const treeData = {
    prompt: "During deep neural network training, attention weights are computed using",
    depth1: [
      { id: "A", token: "scaled_dot", stepLogP: -0.33, prob: 0.72 },
      { id: "B", token: "multi_head", stepLogP: -1.27, prob: 0.28 },
    ],
    depth2: {
      A: [
        { id: "A1", token: "matrix_inversion", stepLogP: -2.12, prob: 0.12 },
        { id: "A2", token: "gradient_zero", stepLogP: -2.52, prob: 0.08 },
      ],
      B: [
        { id: "B1", token: "projection_matrix", stepLogP: -0.16, prob: 0.85 },
        { id: "B2", token: "softmax_kernel", stepLogP: -0.48, prob: 0.62 },
      ],
    },
    depth3: {
      B1: [
        { id: "B1_opt", token: "linear_transform", stepLogP: -0.08, prob: 0.92 },
        { id: "B1_sub", token: "recurrent_bias", stepLogP: -1.51, prob: 0.22 },
      ],
      B2: [
        { id: "B2_sub", token: "stochastic_drop", stepLogP: -1.45, prob: 0.23 },
      ],
    },
  };

  const handleSelectNode = (nodeId: string) => {
    if (isCompleted) return;
    setFeedback(null);
    if (selectedPath.includes(nodeId)) {
      setSelectedPath((prev) => prev.filter((id) => id !== nodeId));
    } else {
      setSelectedPath((prev) => [...prev, nodeId]);
    }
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
            beamPath: selectedPath,
          },
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          msg: data.message || "Solved! Beam Search sequence verified.",
        });
        onSuccess();
      } else {
        setFeedback({
          type: "error",
          msg: data.error || "Incorrect sequence. Trace cumulative log-probabilities &Sigma; log P(w_t) to find the globally optimal beam.",
        });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification request failed. Check network connection." });
    } finally {
      setIsSubmitting(false);
    }
  };

  // State-driven dynamic tree reveals (Must pick a Step 1 beam to expand Step 2)
  const isASelected = selectedPath.includes("A");
  const isBSelected = selectedPath.includes("B");
  const isB1Selected = selectedPath.includes("B1");

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <span>Unit 2 &amp; 4: Autoregressive Transformers</span>
            <span>•</span>
            <span>Beam Search Decoding (Width B = 2)</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Challenge 1: The Beam Search Decoder Maze
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-cyan-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* AI Study Prompt Box */}
      <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-3.5 mb-6 text-xs">
        <button
          onClick={() => setShowAiPrompt(!showAiPrompt)}
          className="w-full flex items-center justify-between font-mono text-cyan-300 font-semibold"
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            💡 Stuck? Copy this Study Prompt into Gemini to learn Beam Search:
          </span>
          {showAiPrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showAiPrompt && (
          <div className="mt-3 pt-3 border-t border-cyan-500/20 text-slate-300 space-y-2 font-sans">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-cyan-500/20 font-mono text-[11px] text-cyan-200 select-text">
              &quot;Explain the exact difference between Greedy Search and Beam Search (with beam width B=2) in autoregressive language models. Why does choosing the highest probability word at step 1 often lead to lower cumulative probability sentences later on? Walk through a small log-probability tree example.&quot;
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>How to solve yourself:</strong> At each depth t, add up the cumulative log-probabilities along the candidate paths: Score = &sum; log P(w_t | w_prev). Retain only the top 2 candidates (Beam Width B = 2) and prune the rest.
            </p>
          </div>
        )}
      </div>

      {/* Scenario Brief */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-6">
        <div className="text-xs text-slate-400 font-mono mb-1">PROMPT PREFIX:</div>
        <div className="text-sm font-semibold text-cyan-300 font-mono mb-3">
          &quot;{treeData.prompt} ...&quot;
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          The transformer language model is generating the next 3 tokens. At each step, you must evaluate candidate paths using <strong>Beam Search with Beam Width B = 2</strong>.
        </p>
        <p className="text-xs text-slate-400 mt-2">
          <strong>Interactive Tree Rules:</strong> Click on candidate nodes to select them and expand their downstream branches. To win, select the 3 nodes that form the globally optimal beam path based on cumulative log-probability (&sum; log P).
        </p>
      </div>

      {/* Interactive Stateful Beam Tree */}
      <div className="space-y-4 mb-6 font-mono text-xs">
        {/* Step 1 */}
        <div>
          <div className="text-[11px] text-slate-400 mb-2 flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
            <span>STEP 1 CANDIDATE TOKENS:</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {treeData.depth1.map((node) => {
              const isSelected = selectedPath.includes(node.id);
              return (
                <button
                  key={node.id}
                  onClick={() => handleSelectNode(node.id)}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    isSelected
                      ? "bg-cyan-950/80 border-cyan-400 text-cyan-100 shadow-lg shadow-cyan-950"
                      : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-white">&quot;{node.token}&quot;</span>
                    <span className="text-[10px] text-slate-400">P = {node.prob}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Step Log-P: <span className="text-cyan-400 font-bold">{node.stepLogP}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2 (Expands dynamically when user selects Step 1 beams) */}
        {(isASelected || isBSelected) && (
          <div className="pt-2 animate-fadeIn">
            <div className="text-[11px] text-slate-400 mb-2 flex items-center gap-2">
              <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
              <span>STEP 2 EXPANSIONS (Select to expand Step 3):</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Branches from A */}
              {isASelected && (
                <div className="space-y-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Branches from &quot;scaled_dot&quot; (Step 1 Log-P = -0.33):</span>
                  {treeData.depth2.A.map((node) => {
                    const isSelected = selectedPath.includes(node.id);
                    return (
                      <button
                        key={node.id}
                        onClick={() => handleSelectNode(node.id)}
                        className={`w-full p-2.5 rounded-lg border text-left transition text-xs ${
                          isSelected
                            ? "bg-red-950/60 border-red-400 text-red-200"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold text-slate-200">&quot;{node.token}&quot;</span>
                          <span className="text-slate-400 text-[10px]">P = {node.prob}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Step Log-P: {node.stepLogP}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Branches from B */}
              {isBSelected && (
                <div className="space-y-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Branches from &quot;multi_head&quot; (Step 1 Log-P = -1.27):</span>
                  {treeData.depth2.B.map((node) => {
                    const isSelected = selectedPath.includes(node.id);
                    return (
                      <button
                        key={node.id}
                        onClick={() => handleSelectNode(node.id)}
                        className={`w-full p-2.5 rounded-lg border text-left transition text-xs ${
                          isSelected
                            ? "bg-indigo-950/80 border-indigo-400 text-indigo-200"
                            : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold text-slate-200">&quot;{node.token}&quot;</span>
                          <span className="text-slate-400 text-[10px]">P = {node.prob}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Step Log-P: {node.stepLogP}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3 (Expands dynamically when user selects Step 2 beam B1) */}
        {isB1Selected && (
          <div className="pt-2 animate-fadeIn">
            <div className="text-[11px] text-slate-400 mb-2 flex items-center gap-2">
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              <span>STEP 3 TERMINAL BEAMS:</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {treeData.depth3.B1.map((node) => {
                const isSelected = selectedPath.includes(node.id);
                return (
                  <button
                    key={node.id}
                    onClick={() => handleSelectNode(node.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      isSelected
                        ? "bg-emerald-950/80 border-emerald-400 text-emerald-100 shadow-lg shadow-emerald-950"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-white">&quot;{node.token}&quot;</span>
                      <span className="text-[10px] text-slate-400">P = {node.prob}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Step Log-P: <span className="text-emerald-400 font-bold">{node.stepLogP}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Selected Sequence Preview */}
      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 mb-4 flex items-center justify-between text-xs font-mono">
        <span className="text-slate-400">Selected Beam Sequence ({selectedPath.length}/3 nodes):</span>
        <span className="text-cyan-300 font-bold">
          {selectedPath.length === 0 ? "(Click nodes above to build path)" : selectedPath.join("  ➔  ")}
        </span>
      </div>

      {/* Feedback Alert Box */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-mono mb-4 border flex items-start gap-2.5 ${
            feedback.type === "success"
              ? "bg-emerald-950/70 border-emerald-500/70 text-emerald-200"
              : "bg-red-950/70 border-red-500/70 text-red-200"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Submit Button */}
      {!isCompleted && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || selectedPath.length < 3}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider transition disabled:opacity-40 shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Validating Path..." : "Validate Beam Search Sequence"}
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
