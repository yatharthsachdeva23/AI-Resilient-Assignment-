"use client";

import React, { useState } from "react";
import { Cpu, Send, AlertTriangle, RefreshCw, Sparkles, CheckCircle2, XCircle, Info, Flame } from "lucide-react";
import { TARGET_FACTS } from "@/lib/lstmFacts";

interface Lab3LstmProps {
  rollNumber: string;
  bestScore: number;
  attempts: number;
  onAttemptCompleted: () => void;
}

export default function Lab3Lstm({ rollNumber, bestScore, attempts, onAttemptCompleted }: Lab3LstmProps) {
  const MAX_BUFFER_CHARS = 240;

  // Stored items array (each element represents an item entered by student)
  const [storedItems, setStoredItems] = useState<string[]>([]);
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

  // Fluff word stripper helper (simulating LSTM forget gate on existing points)
  const decayItemByOneWord = (text: string): string => {
    const words = text.trim().split(/\s+/);
    if (words.length <= 1) return text; // Don't strip if only 1 word left

    // Find first non-essential filler word (prepositions, articles, lowercase fluff)
    const fillerRegex = /^(the|a|an|in|on|at|to|for|of|with|by|from|is|was|will|be|under|due|strictly|officially|after|secretly)$/i;
    let targetIdx = words.findIndex((w) => fillerRegex.test(w));

    if (targetIdx === -1) {
      // If no obvious filler, drop the first word that doesn't contain a number or hyphen
      targetIdx = words.findIndex((w) => !/[\d\-]/.test(w));
    }
    if (targetIdx === -1) targetIdx = 0;

    words.splice(targetIdx, 1);
    return words.join(" ");
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentInput.trim() || isTerminated) return;

    const newAddition = currentInput.trim();
    setCurrentInput("");

    // 1. Decay all previously stored points by 1 word
    const decayedOldItems = storedItems.map((item) => decayItemByOneWord(item));

    // 2. Append new item
    const nextItems = [...decayedOldItems, newAddition];
    const newCombinedText = nextItems.join(" | ");

    setStoredItems(nextItems);
    setTurn((t) => t + 1);

    // 3. Check for Buffer Overflow Tripwire
    if (newCombinedText.length > MAX_BUFFER_CHARS) {
      setIsTerminated(true);
      setTerminationReason(`💥 MEMORY OVERFLOW: Active buffer reached ${newCombinedText.length} bytes (Limit: ${MAX_BUFFER_CHARS} bytes). Session terminated immediately!`);
      // Trigger automatic evaluation on overflow
      evaluateFinalBuffer(newCombinedText, true);
      return;
    }

    // If student finished all 15 points
    if (turn >= 15) {
      setIsTerminated(true);
      setTerminationReason("MISSION COMPLETE: All 15 points entered without exceeding memory capacity.");
      evaluateFinalBuffer(newCombinedText, false);
    }
  };

  const evaluateFinalBuffer = async (text: string, terminatedEarly: boolean) => {
    setIsEvaluating(true);
    try {
      const res = await fetch("/api/evaluate-lstm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          memoryBuffer: text,
          isTerminatedEarly: terminatedEarly,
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
    setStoredItems([]);
    setTurn(1);
    setCurrentInput("");
    setIsTerminated(false);
    setTerminationReason(null);
    setEvalResult(null);
  };

  const currentMissionFact = TARGET_FACTS[Math.min(turn - 1, TARGET_FACTS.length - 1)];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 backdrop-blur-md shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider mb-1">
            <span>Unit 2: Autoregressive &amp; Recurrent Models</span>
            <span>•</span>
            <span>LSTM Forget Gate Decay &amp; Memory Compression</span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Lab 3: The Forget Gate &amp; Context Compression Arena
          </h2>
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
            Active Memory Rules &amp; Forget Gate Dynamics:
          </span>
          <span>Buffer Cap: {MAX_BUFFER_CHARS} Bytes</span>
        </div>
        <p className="text-slate-400 leading-relaxed font-sans text-xs">
          You are given 15 detailed story points. At each turn, extract and insert the information into the finite memory buffer. 
          <strong> Beware:</strong> Like a recurrent neural network, with <em>every prompt turn</em>, all previously stored items experience <strong>decay</strong> (1 non-essential word is removed per turn).
          If your total memory buffer exceeds <strong className="text-red-400 font-mono">{MAX_BUFFER_CHARS} characters</strong> at ANY turn, the session <strong>terminates immediately</strong> and you are scored only on facts preserved up to that moment!
        </p>
      </div>

      {/* Live Memory Buffer Gauge HUD */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-emerald-400" />
            Recurrent Cell Memory State (Turn {Math.min(turn, 15)} / 15):
          </span>
          <span className={`font-bold ${isBufferOverflowed ? "text-red-400 animate-pulse" : currentBufferLength > 180 ? "text-amber-400" : "text-emerald-400"}`}>
            {currentBufferLength} / {MAX_BUFFER_CHARS} Chars ({Math.round((currentBufferLength / MAX_BUFFER_CHARS) * 100)}%)
          </span>
        </div>

        {/* Capacity Bar */}
        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isBufferOverflowed
                ? "bg-red-500"
                : currentBufferLength > 180
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
            style={{ width: `${Math.min(100, (currentBufferLength / MAX_BUFFER_CHARS) * 100)}%` }}
          />
        </div>

        {/* Live Stored Buffer Content */}
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl min-h-[50px] text-xs font-mono text-slate-200 select-all break-words">
          {storedItems.length === 0 ? (
            <span className="text-slate-600 italic">Memory empty. Add your first prompt point below.</span>
          ) : (
            currentBufferText
          )}
        </div>
      </div>

      {/* Interactive Turn Input & 15 Facts Tracker */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Input Console */}
        <div className="space-y-4">
          <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-cyan-400 font-bold">Current Point to Add (#{Math.min(turn, 15)}):</span>
              <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded">
                Target: {currentMissionFact.fact}
              </span>
            </div>
            <p className="text-xs text-slate-300 font-sans italic bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              Point #{turn}: Ensure the key information for &quot;{currentMissionFact.fact}&quot; is encoded into the memory.
            </p>
          </div>

          {/* Form */}
          {!isTerminated ? (
            <form onSubmit={handlePromptSubmit} className="space-y-2 font-mono">
              <input
                type="text"
                placeholder="Type your formatted point (e.g. 'Operative assigned callsign Cipher-9')..."
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!currentInput.trim()}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Commit Point #{turn} &amp; Trigger Forget Step
              </button>
            </form>
          ) : (
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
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

        {/* Right: 15 Target Facts Survival Grid */}
        <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl space-y-3 font-mono text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-300 font-bold">15 Target Facts Survival Matrix:</span>
            {evalResult && (
              <span className="text-emerald-400 font-bold">
                {evalResult.survivedCount} / 15 Survived ({evalResult.score} Pts)
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
            {TARGET_FACTS.map((tf) => {
              const survived = evalResult?.evaluatedFacts?.find((f: any) => f.id === tf.id)?.survived;
              return (
                <div
                  key={tf.id}
                  className={`p-2 rounded-xl border flex items-center justify-between text-[11px] ${
                    evalResult
                      ? survived
                        ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                        : "bg-red-950/40 border-red-500/30 text-red-400"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}
                >
                  <span className="truncate">#{tf.id}. {tf.fact}</span>
                  {evalResult && (
                    survived ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" /> : <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 ml-1" />
                  )}
                </div>
              );
            })}
          </div>

          {!evalResult && !isTerminated && storedItems.length > 0 && (
            <button
              onClick={() => evaluateFinalBuffer(currentBufferText, false)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl transition font-mono"
            >
              Finish Early &amp; Evaluate Current Buffer ({storedItems.length} Points)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
