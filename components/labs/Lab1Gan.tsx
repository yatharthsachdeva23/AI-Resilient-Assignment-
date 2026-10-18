"use client";

import React, { useState } from "react";
import { UploadCloud, CheckCircle2, XCircle, Sparkles, AlertCircle, RefreshCw, Eye, Image as ImageIcon } from "lucide-react";

interface Lab1GanProps {
  rollNumber: string;
  bestScore: number;
  attempts: number;
  onAttemptCompleted: () => void;
}

export default function Lab1Gan({ rollNumber, bestScore, attempts, onAttemptCompleted }: Lab1GanProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const targetCriteria = [
    { id: "c1", label: "Brass Pocket Watch", detail: "Located on the left side, open to approximately 3:45", weight: "20 Pts" },
    { id: "c2", label: "Stack of Two Books", detail: "Two antique leather-bound books stacked on the right side", weight: "20 Pts" },
    { id: "c3", label: "Crystal Glass with Blue Liquid", detail: "Placed between the watch and books, emitting a glowing light", weight: "20 Pts" },
    { id: "c4", label: "Arched Window with Storm", detail: "Background window showing twilight storm with visible lightning bolt", weight: "20 Pts" },
    { id: "c5", label: "Specular Light Reflection", detail: "Blue light reflections visibly cast on the dark polished wood desk", weight: "20 Pts" },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setErrorMsg(null);
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEvaluate = async () => {
    if (!previewUrl) return;
    setIsEvaluating(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/evaluate-gan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber,
          imageBase64: previewUrl,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setEvalResult(data);
        onAttemptCompleted();
      } else {
        setErrorMsg(data.error || "Evaluation failed. Try again.");
      }
    } catch {
      setErrorMsg("Network error connecting to evaluation service.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleResetForReattempt = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setEvalResult(null);
    setErrorMsg(null);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 backdrop-blur-md shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            <span>Unit 3 &amp; 4: Generative Adversarial Networks</span>
            <span>•</span>
            <span>Synthetic Image Synthesis &amp; Discrimination</span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Lab 1: The Discriminator &amp; Precision Prompting Challenge
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Personal Best: </span>
            <span className="text-cyan-400 font-bold">{bestScore} / 100</span>
          </div>
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400">
            Attempts: <span className="text-white font-bold">{attempts}</span>
          </div>
        </div>
      </div>

      {/* Assignment Brief */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-cyan-400" />
          Target Scene Prompting Specification:
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed mb-4">
          You are acting as the <strong>Generator</strong>. Use any text-to-image AI tool of your choice (Midjourney, DALL-E, Bing/Copilot Creator, FLUX, Stable Diffusion, Ideogram) to craft an image that strictly satisfies all 5 visual constraints below. Current image models struggle with multi-object attribute binding&mdash;iterate on your prompt and in-painting until all criteria are met!
        </p>

        {/* 5 Target Constraints */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {targetCriteria.map((crit, idx) => (
            <div key={crit.id} className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/50 text-cyan-300 flex items-center justify-center text-[10px] font-mono shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div className="flex-1">
                <div className="flex justify-between text-xs font-semibold text-white">
                  <span>{crit.label}</span>
                  <span className="font-mono text-[11px] text-cyan-400">{crit.weight}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{crit.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload & Evaluation Workspace */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Box */}
        <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-mono font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-cyan-400" />
              Upload Generated Image (PNG / JPG / WebP):
            </h4>

            {!previewUrl ? (
              <label className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition bg-slate-900/40 hover:bg-slate-900/80 group">
                <UploadCloud className="w-8 h-8 text-slate-500 group-hover:text-cyan-400 transition mb-2" />
                <span className="text-xs font-semibold text-slate-300">Click to select or drag image here</span>
                <span className="text-[10px] text-slate-500 mt-1">Supports images from any generator</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-black aspect-video flex items-center justify-center group">
                <img src={previewUrl} alt="Generated Preview" className="w-full h-full object-contain" />
                <button
                  onClick={handleResetForReattempt}
                  className="absolute top-2 right-2 px-2.5 py-1 bg-black/70 hover:bg-black/90 text-white rounded-lg text-[10px] font-mono flex items-center gap-1 transition backdrop-blur-sm"
                >
                  <RefreshCw className="w-3 h-3" /> Change File
                </button>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 bg-red-950/70 border border-red-500/60 rounded-xl text-xs text-red-300 font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            onClick={handleEvaluate}
            disabled={!previewUrl || isEvaluating}
            className="w-full mt-4 py-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-cyan-950 flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {isEvaluating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                Evaluating Prompt Adherence...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Submit Image for Vision Evaluation
              </>
            )}
          </button>
        </div>

        {/* Evaluation Feedback Panel */}
        <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-mono font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <Eye className="w-4 h-4 text-indigo-400" />
              Discriminator Model Evaluation Breakdown:
            </h4>

            {!evalResult ? (
              <div className="p-8 text-center text-slate-500 text-xs font-mono border border-slate-800/60 rounded-xl">
                Upload your generated image on the left and click submit to run the multi-attribute discriminator check.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-3 rounded-xl font-mono text-xs">
                  <span className="text-slate-400">Attempt Score:</span>
                  <span className={`text-base font-bold ${evalResult.score >= 80 ? "text-emerald-400" : "text-amber-400"}`}>
                    {evalResult.score} / 100 Pts
                  </span>
                </div>

                <div className="space-y-2">
                  {evalResult.checks?.map((c: any) => (
                    <div key={c.id} className="p-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 text-xs font-mono">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          {c.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span>{c.title}</span>
                        </div>
                        <span className={c.passed ? "text-emerald-400" : "text-amber-400"}>
                          +{c.score} pts
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 pl-5">{c.feedback}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {evalResult && (
            <button
              onClick={handleResetForReattempt}
              className="w-full mt-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-Prompt Image &amp; Reattempt Lab 1
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
