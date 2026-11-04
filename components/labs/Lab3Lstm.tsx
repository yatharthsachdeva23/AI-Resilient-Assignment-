"use client";

import React, { useState } from "react";
import { Cpu, Send, AlertTriangle, RefreshCw, Sparkles, CheckCircle2, XCircle, Flame, FileText, ArrowRight, Shield } from "lucide-react";
import AntiAiGuardNotice from "@/components/AntiAiGuardNotice";
import { useBehavioralTelemetry } from "@/lib/behavioralTelemetry";

interface Lab3LstmProps {
  rollNumber: string;
  bestScore: number;
  attempts: number;
  onAttemptCompleted: () => void;
  sessionToken?: string;
  attestationSeed?: string;
  dataset?: {
    themeTitle: string;
    themeDescription?: string;
    facts: Array<{ id: number; label: string; verboseText: string }>;
  };
}

export default function Lab3Lstm({
  rollNumber,
  bestScore,
  attempts,
  onAttemptCompleted,
  sessionToken,
  attestationSeed,
  dataset,
}: Lab3LstmProps) {
  const MAX_BUFFER_CHARS = 240;

  // Behavioral DOM Telemetry Hook
  const { getInteractionToken, resetMetrics } = useBehavioralTelemetry(sessionToken, attestationSeed);

  // Authenticated unique 15-item dataset assigned to this candidate (passed from secure session)
  const activeDataset = dataset || {
    themeTitle: "Assigned Intelligence Operation",
    facts: [],
  };

  // Stored items array (each element represents a distilled point entered by student)
  const [storedItems, setStoredItems] = useState<string[]>([]);
  const [turnHistory, setTurnHistory] = useState<Array<{ turn: number; input: string }>>([]);
  const [turn, setTurn] = useState<number>(1);
  const [currentInput, setCurrentInput] = useState<string>("");
  const [isTerminated, setIsTerminated] = useState<boolean>(false);
  const [terminationReason, setTerminationReason] = useState<string | null>(null);

  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  // Compute total active buffer text
  const currentBufferText = storedItems.join(" | ");
  const currentBufferLength = currentBufferText.length;
  const isBufferOverflowed = currentBufferLength > MAX_BUFFER_CHARS;

  // Prune 1 non-essential word from an existing memory element to simulate LSTM forget gate decay
  const decayItemByOneWord = (text: string): string => {
    const trimmed = text.trim();
    if (!trimmed) return "";
    const words = trimmed.split(/\s+/).filter(Boolean);

    if (words.length <= 1) {
      // Memory decay exhausts the single isolated word (catastrophic forgetting)
      return "";
    }

    // Common filler words list (prepositions, articles, auxiliary words)
    const fillerRegex = /^(the|a|an|in|on|at|to|for|of|with|by|from|is|was|will|be|and|or|under|over|due|strictly|officially|after|secretly|unit|field|covert|primary|secure|tactical|emergency|all|our|this|that)$/i;
    let targetIdx = words.findIndex((w) => fillerRegex.test(w));

    if (targetIdx === -1) {
      // If no obvious filler, drop the first word that doesn't contain digits or hyphens
      targetIdx = words.findIndex((w) => !/[\d\-]/.test(w));
    }
    if (targetIdx === -1) targetIdx = 0;

    words.splice(targetIdx, 1);
    return words.join(" ");
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentInput.trim() || isTerminated || isEvaluating) return;

    const newAddition = currentInput.trim();

    // Anti-Padding Guardrail: Reject repetitive dummy tokens (e.g., "a a a a" or "the the")
    // used to artificially sacrifice stop-words and circumvent recurrent forget gates
    if (/\b(\w+)(\s+\1){1,}/i.test(newAddition)) {
      alert("⚠️ Security Guardrail: Repetitive dummy padding tokens are rejected by the recurrent cell. Please enter a natural, concise distilled phrase.");
      return;
    }

    const inputWords = newAddition.split(/\s+/).filter(Boolean);
    const shortWords = inputWords.filter((w) => w.length <= 2);
    if (shortWords.length >= 3 && shortWords.length / inputWords.length >= 0.5) {
      alert("⚠️ Security Guardrail: Artificial token padding detected. Stop-word sacrifice sequences cannot be used to bypass recurrent decay.");
      return;
    }

    setCurrentInput("");

    // 1. Trigger Recurrent Forget Step: Every previously stored item loses 1 word!
    const decayedOldItems = storedItems
      .map((item) => decayItemByOneWord(item))
      .filter((item) => item.length > 0);

    // 2. Append new distilled point
    const nextItems = [...decayedOldItems, newAddition];
    const newCombinedText = nextItems.join(" | ");

    const updatedHistory = [...turnHistory, { turn, input: newAddition }];
    setStoredItems(nextItems);
    setTurnHistory(updatedHistory);

    // 3. Immediate Automatic Overflow Tripwire: Exceeding 240 chars terminates session instantly
    if (newCombinedText.length > MAX_BUFFER_CHARS) {
      setIsTerminated(true);
      setTerminationReason(
        `💥 MEMORY OVERFLOW: Active buffer reached ${newCombinedText.length} bytes (Strict Limit: ${MAX_BUFFER_CHARS} bytes). Recurrent cell collapsed! Auto-evaluating surviving information.`
      );
      await evaluateFinalBuffer(newCombinedText, true, updatedHistory);
      return;
    }

    // 4. Automatic Completion: When item 15 is entered without overflowing
    if (turn >= 15) {
      setIsTerminated(true);
      setTerminationReason("✅ ALL 15 INTEL ITEMS ENCODED: Memory capacity preserved under limit. Auto-evaluating.");
      await evaluateFinalBuffer(newCombinedText, false, updatedHistory);
      return;
    }

    setTurn((t) => t + 1);
  };

  const evaluateFinalBuffer = async (text: string, terminatedEarly: boolean, historyToSubmit?: Array<{ turn: number; input: string }>) => {
    setIsEvaluating(true);
    try {
      const activeToken =
        sessionToken ||
        (typeof window !== "undefined"
          ? sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token") || ""
          : "");

      const interactionToken = await getInteractionToken();

      const res = await fetch("/api/evaluate-lstm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
          ...(interactionToken ? { "x-interaction-attestation": interactionToken } : {}),
        },
        body: JSON.stringify({
          rollNumber,
          memoryBuffer: text,
          isTerminatedEarly: terminatedEarly,
          turnHistory: historyToSubmit || turnHistory,
          sessionToken: activeToken,
          interactionToken,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setEvalResult(data);
        onAttemptCompleted();
      }
    } catch (e) {
      console.error("Evaluation error:", e);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleResetForReattempt = () => {
    resetMetrics();
    setStoredItems([]);
    setTurnHistory([]);
    setTurn(1);
    setCurrentInput("");
    setIsTerminated(false);
    setTerminationReason(null);
    setEvalResult(null);
  };

  // Current verbose story fact to present to candidate
  const currentStoryItem =
    activeDataset.facts && activeDataset.facts.length > 0
      ? activeDataset.facts[Math.min(turn - 1, activeDataset.facts.length - 1)]
      : undefined;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 backdrop-blur-md shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider mb-1">
            <span>Unit 2: Autoregressive &amp; Recurrent Models</span>
            <span>•</span>
            <span>LSTM Forget Gate Decay &amp; Context Compression</span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Lab 3: The Forget Gate &amp; Context Compression Arena
          </h2>
          <div className="text-xs font-mono text-cyan-300 mt-1">
            Assigned Mission Scenario: <strong className="text-white">{activeDataset.themeTitle}</strong>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Personal Best: </span>
            <span className="text-emerald-400 font-bold">{bestScore} / 100</span>
          </div>
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400">
            Attempts: <span className="text-white font-bold">{attempts}</span>
          </div>
        </div>
      </div>

      {/* Rules Banner */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 text-xs font-mono text-slate-300 space-y-2">
        <div className="flex items-center justify-between text-amber-400 font-bold">
          <span className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            Recurrent Memory Constraints &amp; Forget Gate Dynamics:
          </span>
          <span className="text-emerald-400 font-bold">Capacity Cap: {MAX_BUFFER_CHARS} Bytes</span>
        </div>
        <p className="text-slate-400 leading-relaxed font-sans text-xs">
          You are given <strong>15 long verbose intel reports</strong> unique to your mission. For each turn, identify the essential information and insert your distilled encoding into the finite memory cell. 
          <strong> Beware:</strong> With <em>every prompt submission</em>, all previously stored items experience <strong>forget gate decay</strong> (1 word is stripped from each existing point). If your total memory buffer exceeds <strong className="text-red-400 font-mono">{MAX_BUFFER_CHARS} characters</strong> at ANY moment, the session <strong>terminates immediately</strong> and only surviving facts are scored.
        </p>
      </div>

      {/* Live Memory Buffer Gauge HUD */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-emerald-400" />
            Active LSTM Cell Memory State (Turn {Math.min(turn, 15)} / 15):
          </span>
          <span
            className={`font-bold ${
              isBufferOverflowed
                ? "text-red-400 animate-pulse"
                : currentBufferLength > 190
                ? "text-amber-400"
                : "text-emerald-400"
            }`}
          >
            {currentBufferLength} / {MAX_BUFFER_CHARS} Chars ({Math.round((currentBufferLength / MAX_BUFFER_CHARS) * 100)}%)
          </span>
        </div>

        {/* Capacity Bar */}
        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isBufferOverflowed
                ? "bg-red-500"
                : currentBufferLength > 190
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
            style={{ width: `${Math.min(100, (currentBufferLength / MAX_BUFFER_CHARS) * 100)}%` }}
          />
        </div>

        {/* Live Stored Buffer Content with visual word-decay badges */}
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl min-h-[50px] text-xs font-mono text-slate-200">
          {storedItems.length === 0 ? (
            <span className="text-slate-600 italic">Memory cell empty. Read Verbose Intel Item #1 below and add your distilled point.</span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {storedItems.map((item, idx) => (
                <span
                  key={idx}
                  className="bg-slate-950 border border-slate-700/80 px-2.5 py-1 rounded-lg text-emerald-300 flex items-center gap-1.5 shadow-sm"
                >
                  <span className="text-[10px] text-slate-500 font-bold">#{idx + 1}:</span>
                  <span>{item}</span>
                  <span className="text-[9px] bg-slate-800/80 text-amber-300 px-1.5 py-0.5 rounded font-mono">
                    {item.trim().split(/\s+/).filter(Boolean).length}w
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {storedItems.length > 1 && (
          <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1">
            <span>Active Memory Blocks: {storedItems.length}</span>
            <span className="text-amber-400/80">Each previous block decayed by 1 word this turn</span>
          </div>
        )}
      </div>

      {/* Interactive Turn Input & 15 Facts Tracker */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Input Console & Verbose Intel Prompt */}
        <div className="space-y-4">
          <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2.5">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-cyan-400 font-bold flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                Verbose Intel Report ({turn} of 15):
              </span>
              <span className="text-[10px] bg-cyan-950 border border-cyan-800 text-cyan-300 px-2 py-0.5 rounded font-mono">
                Item #{turn}
              </span>
            </div>

            {/* Verbose Text provided to candidate (keywords are NOT revealed) */}
            <div
              onCopy={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className="p-3.5 bg-slate-900/90 rounded-xl border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans italic border-l-2 border-l-cyan-500 select-none"
            >
              &quot;{currentStoryItem ? currentStoryItem.verboseText : "Loading mission intelligence report..."}&quot;
            </div>

            <div className="text-[11px] text-slate-400 font-sans">
              Extract and distill the key information from above. Type your formatted phrase below and commit to trigger the next recurrent step.
            </div>

            <AntiAiGuardNotice locationTag="Memory Intel Report" compact={true} />
          </div>

          {/* Form */}
          {!isTerminated ? (
            <form onSubmit={handlePromptSubmit} className="space-y-2 font-mono">
              <input
                type="text"
                placeholder="Type your distilled point to store into memory..."
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData?.getData("text") || "";
                  if (pasted.length > 25) {
                    e.preventDefault();
                    alert("⚠️ Institutional Security Guardrail: External clipboard pasting into the recurrent cell is restricted. Please type your distilled point manually to demonstrate human cognitive synthesis.");
                  }
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-emerald-500 placeholder:text-slate-600"
              />
              <button
                type="submit"
                disabled={!currentInput.trim() || isEvaluating}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Commit Item #{turn} &amp; Decay Prior Items
              </button>
            </form>
          ) : (
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{terminationReason}</span>
              </div>
              <button
                onClick={handleResetForReattempt}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer font-mono"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reattempt Lab 3 (Start Over)
              </button>
            </div>
          )}
        </div>

        {/* Right: 15 Intel Items Survival Matrix */}
        <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl space-y-3 font-mono text-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-2.5">
              <span className="text-slate-300 font-bold">15 Intel Items Survival Matrix:</span>
              {evalResult && (
                <span className="text-emerald-400 font-bold">
                  {evalResult.survivedCount} / 15 Survived ({evalResult.score} Pts)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {(activeDataset.facts || []).map((tf) => {
                const survived = evalResult?.evaluatedFacts?.find((f: any) => f.id === tf.id)?.survived;
                return (
                  <div
                    key={tf.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between text-[11px] ${
                      evalResult
                        ? survived
                          ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                          : "bg-red-950/40 border-red-500/30 text-red-400"
                        : tf.id === turn
                        ? "bg-cyan-950/40 border-cyan-500/50 text-cyan-300"
                        : tf.id < turn
                        ? "bg-slate-900/80 border-slate-700 text-slate-300"
                        : "bg-slate-900/40 border-slate-800/80 text-slate-500"
                    }`}
                  >
                    <span className="truncate">
                      #{tf.id}. {tf.label}
                    </span>
                    {evalResult ? (
                      survived ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 ml-1" />
                      )
                    ) : tf.id < turn ? (
                      <span className="text-[10px] text-slate-400 shrink-0 ml-1">In Buffer</span>
                    ) : tf.id === turn ? (
                      <span className="text-[10px] text-cyan-400 font-bold shrink-0 ml-1">Current</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {evalResult && (
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex justify-between items-center">
              <span>Personal Best Retained:</span>
              <span className="text-emerald-400 font-bold">{bestScore} / 100</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
