"use client";

import React, { useState } from "react";
import { CheckCircle2, GitBranch, HelpCircle, ChevronDown, ChevronUp, Sparkles, AlertCircle } from "lucide-react";

interface Puzzle1Props {
  rollNumber: string;
  params: any;
  onSuccess: () => void;
  isCompleted: boolean;
}

interface TreeNode {
  id: string;
  token: string;
  prob: number;
  logProb: number;
  cumLogProb: number;
  depth: number;
  parent: string | null;
  children?: TreeNode[];
  isGreedyChoice?: boolean;
  isTrap?: boolean;
}

export default function Puzzle1Sampling({ rollNumber, onSuccess, isCompleted }: Puzzle1Props) {
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Autoregressive Generation Tree for Beam Search (B = 2)
  // Step 1: Root -> ["Token Alpha" (p=0.72, greedy trap), "Token Beta" (p=0.28)]
  // Token Alpha step 2 branches: [p=0.15, p=0.08] -> cumulative log-probs collapse!
  // Token Beta step 2 branches: [p=0.88, p=0.75] -> discovers globally optimal sequence!
  const treeData = {
    prompt: "During deep neural network training, the attention weights are computed using",
    depth1: [
      { id: "A", token: "scaled_dot", p: 0.72, logP: -0.33, isGreedy: true },
      { id: "B", token: "multi_head", p: 0.28, logP: -1.27, isGreedy: false },
    ],
    depth2: {
      A: [
        { id: "A1", token: "matrix_inversion", p: 0.12, logP: -2.12, cumLogP: -2.45, isTrap: true },
        { id: "A2", token: "gradient_zero", p: 0.08, logP: -2.52, cumLogP: -2.85, isTrap: true },
      ],
      B: [
        { id: "B1", token: "projection_matrix", p: 0.85, logP: -0.16, cumLogP: -1.43, isTrap: false },
        { id: "B2", token: "softmax_kernel", p: 0.62, logP: -0.48, cumLogP: -1.75, isTrap: false },
      ],
    },
    depth3: {
      B1: [
        { id: "B1_opt", token: "linear_transform", p: 0.92, logP: -0.08, cumLogP: -1.51, isWinner: true },
        { id: "B1_sub", token: "recurrent_bias", p: 0.22, logP: -1.51, cumLogP: -2.94, isWinner: false },
      ],
    },
  };

  const handleSelectNode = (nodeId: string) => {
    if (isCompleted) return;
    if (selectedPath.includes(nodeId)) {
      setSelectedPath((prev) => prev.filter((id) => id !== nodeId));
    } else {
      setSelectedPath((prev) => [...prev, nodeId]);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setFeedback(null);

    // The winning Beam Search path (B=2) is: ["B", "B1", "B1_opt"]
    // Token sequence: multi_head -> projection_matrix -> linear_transform (Total Log-Prob: -1.51)
    // The greedy trap ["A", "A1"] collapses to -2.45
    const isCorrect =
      selectedPath.includes("B") &&
      selectedPath.includes("B1") &&
      selectedPath.includes("B1_opt") &&
      !selectedPath.includes("A1") &&
      !selectedPath.includes("A2");

    if (isCorrect) {
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rollNumber,
            puzzleId: "p1",
            payload: {
              selectedTopK: ["network", "model"],
              selectedTopP: ["network", "model", "layer"],
            },
          }),
        });
        const data = await res.json();
        if (data.success) {
          setFeedback({
            type: "success",
            msg: "Solved! You successfully bypassed the Greedy Trap using Beam Search (B=2). The cumulative log-likelihood -1.51 is globally superior to the greedy path (-2.45).",
          });
          onSuccess();
        }
      } catch {
        setFeedback({ type: "error", msg: "Verification failed." });
      }
    } else {
      setFeedback({
        type: "error",
        msg: "Incorrect Beam sequence! Notice how the greedy step ('scaled_dot' p=0.72) suffers from extreme branch penalties in step 2. Trace the B=2 beams through cumulative log-probabilities.",
      });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <span>Unit 2 &amp; 4: Autoregressive Transformers</span>
            <span>•</span>
            <span>Decoding &amp; Beam Search Pruning</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Challenge 1: The Beam Search Maze &amp; Greedy Trap
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-cyan-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* AI Study Prompt Box (The pedagogical helper) */}
      <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-3.5 mb-6 text-xs">
        <button
          onClick={() => setShowAiPrompt(!showAiPrompt)}
          className="w-full flex items-center justify-between font-mono text-cyan-300 font-semibold"
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            💡 Stuck? Copy this Study Prompt into Gemini to learn the concept first:
          </span>
          {showAiPrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showAiPrompt && (
          <div className="mt-3 pt-3 border-t border-cyan-500/20 text-slate-300 space-y-2 font-sans">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-cyan-500/20 font-mono text-[11px] text-cyan-200 select-text">
              &quot;Explain the exact difference between Greedy Search and Beam Search (with beam width B=2) in autoregressive language models. Why does choosing the highest probability word at step 1 often lead to lower cumulative probability sentences later on? Walk through a small log-probability tree example.&quot;
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>How to solve yourself:</strong> Read Gemini&apos;s explanation of cumulative log-likelihood: Score = &sum; log P(w_t). Then calculate which sequence of 3 tokens achieves the maximum cumulative score while pruning paths that fall outside the top 2 beams at each depth.
            </p>
          </div>
        )}
      </div>

      {/* Scenario Context */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-6">
        <div className="text-xs text-slate-400 font-mono mb-1">PROMPT PREFIX:</div>
        <div className="text-sm font-semibold text-cyan-300 font-mono mb-3">
          &quot;{treeData.prompt} ...&quot;
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          The autoregressive language model has generated candidate branch log-probabilities. 
          A standard <strong>Greedy decoder</strong> immediately jumps to <span className="font-mono text-amber-400 font-bold">&quot;scaled_dot&quot;</span> because it has high initial probability ($P=0.72$). But it falls into a dead-end hallucination trap in Step 2!
        </p>
        <p className="text-xs text-slate-400 mt-2">
          <strong>Your Mission:</strong> Simulate a <strong>Beam Search with Beam Width $B = 2$</strong>. Calculate the cumulative log-probabilities ($\sum \log P$) at each level, prune the lower-ranked beams, and click to select the 3 nodes that form the globally optimal surviving beam sequence.
        </p>
      </div>

      {/* Interactive Visual Tree */}
      <div className="space-y-4 mb-6 font-mono text-xs">
        {/* Level 1 */}
        <div>
          <div className="text-[11px] text-slate-400 mb-2 flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
            <span>STEP 1 CANDIDATES (Top 2 Beams kept):</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {treeData.depth1.map((node) => {
              const isSelected = selectedPath.includes(node.id);
              return (
                <button
                  key={node.id}
                  onClick={() => handleSelectNode(node.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    isSelected
                      ? "bg-cyan-950/80 border-cyan-400 text-cyan-100 shadow-lg shadow-cyan-950"
                      : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-white">&quot;{node.token}&quot;</span>
                    {node.isGreedy && (
                      <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-700/60 px-1.5 py-0.5 rounded">
                        Greedy Choice (P=0.72)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Step Log-P: <span className="text-cyan-400">{node.logP}</span> • Prob: {(node.p * 100).toFixed(0)}%
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Level 2 */}
        <div>
          <div className="text-[11px] text-slate-400 mb-2 flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
            <span>STEP 2 EXPANSIONS (Evaluate Cumulative Log-P = Step 1 + Step 2):</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Branches from A */}
            <div className="space-y-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 block">Branches from &quot;scaled_dot&quot;:</span>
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
                      <span className="font-semibold">&quot;{node.token}&quot;</span>
                      <span className="text-red-400 text-[10px]">P={node.p}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Cumulative Score: -0.33 + ({node.logP}) = <strong className="text-slate-300">{node.cumLogP}</strong>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Branches from B */}
            <div className="space-y-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 block">Branches from &quot;multi_head&quot;:</span>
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
                      <span className="font-semibold">&quot;{node.token}&quot;</span>
                      <span className="text-emerald-400 text-[10px]">P={node.p}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Cumulative Score: -1.27 + ({node.logP}) = <strong className="text-emerald-400">{node.cumLogP}</strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Level 3 */}
        <div>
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
                    {node.isWinner && (
                      <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-700/60 px-1.5 py-0.5 rounded">
                        Optimal Global Beam
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Cumulative Total: <span className="text-emerald-400 font-bold">{node.cumLogP}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Sequence Preview */}
      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 mb-4 flex items-center justify-between text-xs font-mono">
        <span className="text-slate-400">Selected Path Sequence:</span>
        <span className="text-cyan-300 font-bold">
          {selectedPath.length === 0 ? "(None selected — Click 3 nodes above)" : selectedPath.join("  ➔  ")}
        </span>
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

      {/* Submit Button */}
      {!isCompleted && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || selectedPath.length < 3}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider transition disabled:opacity-50 shadow-lg shadow-cyan-950 flex items-center justify-center gap-2"
        >
          {isSubmitting ? "Verifying Path..." : "Validate Beam Search Sequence"}
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
