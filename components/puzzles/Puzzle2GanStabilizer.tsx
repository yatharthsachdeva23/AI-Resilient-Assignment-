"use client";

import React, { useState, useEffect, useRef } from "react";
import { CheckCircle2, Play, RotateCcw, Activity, ShieldCheck, Flame } from "lucide-react";

interface Puzzle2Props {
  rollNumber: string;
  params: {
    targetEpochsRequired: number;
    initialModeCollapseSeverity: number;
  };
  onSuccess: () => void;
  isCompleted: boolean;
}

export default function Puzzle2GanStabilizer({ rollNumber, params, onSuccess, isCompleted }: Puzzle2Props) {
  // Hyperparameter sliders
  const [lrD, setLrD] = useState<number>(0.0035); // Initial: Discriminator LR too high
  const [lrG, setLrG] = useState<number>(0.0008); // Initial: Generator LR too low
  const [labelSmoothing, setLabelSmoothing] = useState<boolean>(false);
  const [addNoise, setAddNoise] = useState<boolean>(false);

  // Simulation state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [epoch, setEpoch] = useState<number>(0);
  const [gloss, setGloss] = useState<number>(3.8);
  const [dloss, setDloss] = useState<number>(0.08);
  const [fid, setFid] = useState<number>(78);
  const [consecutiveGreen, setConsecutiveGreen] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<Array<{ epoch: number; gloss: number; dloss: number; fid: number }>>([]);

  const resetSim = () => {
    setIsRunning(false);
    setEpoch(0);
    setGloss(3.8);
    setDloss(0.08);
    setFid(78);
    setConsecutiveGreen(0);
    historyRef.current = [];
    setFeedback(null);
  };

  useEffect(() => {
    let interval: any = null;

    if (isRunning && !isCompleted) {
      interval = setInterval(() => {
        setEpoch((prevEpoch) => {
          const nextEpoch = prevEpoch + 1;

          // Physics-inspired simulation of GAN Minimax dynamic
          // In GANs: If lrD is much higher than lrG and no smoothing, D overpowers G -> dloss -> 0, gloss -> high, FID high.
          // If lrG is reasonable (0.0015 - 0.0030) and lrD is balanced (0.0005 - 0.0015) and label smoothing is ON:
          // System enters stable Nash equilibrium!
          setDloss((prevD) => {
            const targetD = labelSmoothing ? 0.65 : 0.45;
            let step = (lrD - 0.001) * 20;
            if (addNoise) step -= 0.15;
            let nextD = prevD + (targetD - prevD) * 0.15 - step * 0.1;
            nextD += (Math.random() - 0.5) * 0.06;
            return Math.max(0.02, Math.min(3.5, parseFloat(nextD.toFixed(2))));
          });

          setGloss((prevG) => {
            const ratio = lrG / (lrD || 0.0001);
            let targetG = ratio > 1.2 ? 0.8 : 2.5;
            if (labelSmoothing) targetG -= 0.3;
            let nextG = prevG + (targetG - prevG) * 0.18 + (Math.random() - 0.5) * 0.08;
            return Math.max(0.1, Math.min(5.0, parseFloat(nextG.toFixed(2))));
          });

          setFid((prevFid) => {
            // FID evaluates synthetic quality and diversity (lower is better, < 20 is target)
            const isBalanced = lrG >= 0.0012 && lrD <= 0.0018 && (labelSmoothing || addNoise);
            let nextFid: number;
            if (isBalanced) {
              nextFid = Math.max(12, prevFid - 4.5 + (Math.random() - 0.5) * 1.5);
            } else {
              nextFid = Math.min(95, prevFid + 2.5 + (Math.random() - 0.5) * 1.5);
            }
            const cleanFid = parseFloat(nextFid.toFixed(1));

            // Green zone check: FID < 20
            if (cleanFid < 20) {
              setConsecutiveGreen((c) => {
                const nextCount = c + 1;
                if (nextCount >= params.targetEpochsRequired) {
                  // Trigger verification!
                  setIsRunning(false);
                  verifySolution(nextCount, cleanFid);
                }
                return nextCount;
              });
            } else {
              setConsecutiveGreen(0);
            }

            return cleanFid;
          });

          // Save history for canvas plotting
          historyRef.current.push({
            epoch: nextEpoch,
            gloss,
            dloss,
            fid,
          });
          if (historyRef.current.length > 40) historyRef.current.shift();

          return nextEpoch;
        });
      }, 700);
    }

    return () => clearInterval(interval);
  }, [isRunning, lrD, lrG, labelSmoothing, addNoise, isCompleted, params.targetEpochsRequired, gloss, dloss, fid]);

  // Render loss curves onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background grid
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    const history = historyRef.current;
    if (history.length < 2) return;

    const maxPoints = 40;
    const stepX = canvas.width / (maxPoints - 1);

    // Plot Generator Loss (Cyan)
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((h, i) => {
      const x = i * stepX;
      const y = canvas.height - (h.gloss / 5.0) * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Plot Discriminator Loss (Amber)
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((h, i) => {
      const x = i * stepX;
      const y = canvas.height - (h.dloss / 5.0) * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [epoch]);

  const verifySolution = async (consecutiveCount: number, currentFid: number) => {
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          puzzleId: "p2",
          payload: {
            consecutiveEpochsInGreen: consecutiveCount,
            finalFid: currentFid,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: "success", msg: data.message });
        onSuccess();
      } else {
        setFeedback({ type: "error", msg: data.error });
      }
    } catch {
      setFeedback({ type: "error", msg: "Verification request failed." });
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 uppercase tracking-wider mb-1">
            <span>Unit 3: Generative Adversarial Networks</span>
            <span>•</span>
            <span>Minimax Equilibrium &amp; Mode Collapse</span>
          </div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Puzzle 2: Real-Time GAN Training Stabilizer
            {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          </h3>
        </div>
        <div className="text-right font-mono text-xs text-slate-400">
          Weight: <span className="text-amber-400 font-bold">25 Pts</span>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 mb-6 text-xs text-slate-300 leading-relaxed">
        <p className="mb-2">
          The GAN is currently failing: the <strong>Discriminator is overpowering the Generator</strong> (loss &rarr; 0), causing mode collapse and an unacceptable FID score (above 70).
        </p>
        <div className="text-slate-400">
          <strong>Objective:</strong> Adjust the learning rates and stabilization techniques (Label Smoothing or Noise) to guide the <strong>FID Score below 20 (Green Zone)</strong> for <span className="text-amber-300 font-mono font-bold">{params.targetEpochsRequired} consecutive epochs</span>.
        </div>
      </div>

      {/* Live Metric Gauges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 font-mono text-xs">
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
          <div className="text-slate-500 mb-1">Epoch:</div>
          <div className="text-lg font-bold text-slate-100">{epoch}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
          <div className="text-cyan-400 mb-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
            Generator Loss:
          </div>
          <div className="text-lg font-bold text-cyan-300">{gloss.toFixed(2)}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
          <div className="text-amber-400 mb-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
            Discriminator Loss:
          </div>
          <div className="text-lg font-bold text-amber-300">{dloss.toFixed(2)}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
          <div className="text-slate-400 mb-1">FID Score:</div>
          <div className={`text-lg font-bold ${fid < 20 ? "text-emerald-400 animate-pulse" : fid < 40 ? "text-amber-400" : "text-red-400"}`}>
            {fid.toFixed(1)} {fid < 20 ? "[GREEN]" : "[POOR]"}
          </div>
        </div>
      </div>

      {/* Real-time Loss Curves Canvas */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-6 relative">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
          <span>Live Loss Dynamics (G vs D)</span>
          <div className="flex items-center gap-3">
            <span className="text-cyan-400">━ G Loss</span>
            <span className="text-amber-400">━ D Loss</span>
          </div>
        </div>
        <canvas ref={canvasRef} width={640} height={140} className="w-full h-36 rounded bg-slate-950" />
      </div>

      {/* Interactive Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
        {/* Discriminator LR */}
        <div>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-300">Discriminator LR:</span>
            <span className="text-amber-400">{lrD.toFixed(4)}</span>
          </div>
          <input
            type="range"
            min={0.0002}
            max={0.005}
            step={0.0001}
            value={lrD}
            disabled={isCompleted}
            onChange={(e) => setLrD(parseFloat(e.target.value))}
            className="w-full accent-amber-500 bg-slate-800 cursor-pointer"
          />
          <span className="text-[10px] text-slate-500">Lower this if Discriminator is overpowering</span>
        </div>

        {/* Generator LR */}
        <div>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-300">Generator LR:</span>
            <span className="text-cyan-400">{lrG.toFixed(4)}</span>
          </div>
          <input
            type="range"
            min={0.0002}
            max={0.005}
            step={0.0001}
            value={lrG}
            disabled={isCompleted}
            onChange={(e) => setLrG(parseFloat(e.target.value))}
            className="w-full accent-cyan-500 bg-slate-800 cursor-pointer"
          />
          <span className="text-[10px] text-slate-500">Increase this if Generator gradients are vanishing</span>
        </div>

        {/* Toggles */}
        <div className="flex items-center gap-4 col-span-1 md:col-span-2 pt-2 border-t border-slate-800">
          <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={labelSmoothing}
              disabled={isCompleted}
              onChange={(e) => setLabelSmoothing(e.target.checked)}
              className="accent-emerald-500 rounded"
            />
            <span>Enable One-Sided Label Smoothing (Real = 0.9)</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={addNoise}
              disabled={isCompleted}
              onChange={(e) => setAddNoise(e.target.checked)}
              className="accent-indigo-500 rounded"
            />
            <span>Inject Gaussian Noise to Inputs</span>
          </label>
        </div>
      </div>

      {/* Stability Progress Bar */}
      <div className="mb-6 bg-slate-950 p-3 rounded-xl border border-slate-800">
        <div className="flex justify-between text-xs font-mono mb-1.5">
          <span className="text-slate-400">Green Zone Stability Streak:</span>
          <span className="text-emerald-400 font-bold">
            {consecutiveGreen} / {params.targetEpochsRequired} Epochs
          </span>
        </div>
        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full transition-all duration-300"
            style={{ width: `${Math.min(100, (consecutiveGreen / params.targetEpochsRequired) * 100)}%` }}
          />
        </div>
      </div>

      {/* Feedback */}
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

      {/* Action Buttons */}
      {!isCompleted && (
        <div className="flex gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex-1 py-2.5 rounded-xl font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 ${
              isRunning
                ? "bg-amber-600/30 border border-amber-500 text-amber-200 hover:bg-amber-600/40"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950"
            }`}
          >
            {isRunning ? (
              <>
                <Flame className="w-4 h-4 animate-bounce text-amber-400" />
                Pause Training
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start GAN Training Loop
              </>
            )}
          </button>
          <button
            onClick={resetSim}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      )}
    </div>
  );
}
