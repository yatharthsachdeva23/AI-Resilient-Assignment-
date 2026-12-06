"use client";

import React, { useState } from "react";
import { UploadCloud, CheckCircle2, XCircle, Sparkles, AlertCircle, RefreshCw, Eye, Image as ImageIcon, User, ListChecks, FileText, Layers, Compass, ShieldAlert, AlertTriangle, Info } from "lucide-react";
import AntiAiGuardNotice from "@/components/AntiAiGuardNotice";
import AntiAiWatermarkedPassage from "./AntiAiWatermarkedPassage";
import { useBehavioralTelemetry } from "@/lib/behavioralTelemetry";

interface Lab1GanProps {
  rollNumber: string;
  bestScore: number;
  attempts: number;
  onAttemptCompleted: () => void;
  sessionToken?: string;
  attestationSeed?: string;
  assignment?: {
    puzzleKey?: string;
    rollNumber?: string;
    studentName?: string;
    themeTitle: string;
    themeDescription?: string;
    brief?: string;
    verboseDossier?: {
      missionBrief: string;
      spatialLayout: string;
      infrastructureAndAssets: string;
      personnelProtocol: string;
      strictProhibitions: string;
    };
    checklist: string[];
  };
}

export default function Lab1Gan({
  rollNumber,
  bestScore,
  attempts,
  onAttemptCompleted,
  sessionToken,
  attestationSeed,
  assignment,
}: Lab1GanProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"dossier" | "checklist">("dossier");

  // Behavioral DOM Telemetry Hook
  const { getInteractionToken, resetMetrics } = useBehavioralTelemetry(sessionToken, attestationSeed);

  const activeAssignment = assignment || {
    rollNumber,
    studentName: "Candidate",
    themeTitle: "Assigned Image Composition",
    checklist: [],
  };

  const optimizeImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image format."));
        img.onload = () => {
          try {
            const maxDimension = 1280;
            let width = img.width;
            let height = img.height;

            if (width > maxDimension || height > maxDimension) {
              if (width > height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
              } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve(dataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            const optimized = canvas.toDataURL("image/jpeg", 0.85);
            resolve(optimized);
          } catch {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setErrorMsg(null);
      try {
        const optimizedUrl = await optimizeImage(file);
        setPreviewUrl(optimizedUrl);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to load image. Please choose another file.");
      }
    }
  };

  const handleEvaluate = async () => {
    if (!previewUrl) return;
    setIsEvaluating(true);
    setErrorMsg(null);

    try {
      const activeToken =
        sessionToken ||
        (typeof window !== "undefined"
          ? sessionStorage.getItem("dtu_session_token") || localStorage.getItem("dtu_session_token") || ""
          : "");

      const interactionToken = await getInteractionToken();

      const res = await fetch("/api/evaluate-gan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
          ...(interactionToken ? { "x-interaction-attestation": interactionToken } : {}),
        },
        body: JSON.stringify({
          rollNumber,
          imageBase64: previewUrl,
          sessionToken: activeToken,
          interactionToken,
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        const text = await res.text().catch(() => "");
        throw new Error(text || `Evaluation server error (HTTP ${res.status}). Please try again.`);
      }

      if (res.ok && data?.success) {
        setEvalResult(data);
        setErrorMsg(null);
        onAttemptCompleted();
      } else {
        setEvalResult(null);
        setErrorMsg(data?.error || `Evaluation failed (HTTP ${res.status}). Try again.`);
      }
    } catch (err: any) {
      console.error("Evaluation network error:", err);
      setErrorMsg(err?.message || "Network error connecting to evaluation service.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleResetForReattempt = () => {
    resetMetrics();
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
            <span>Target Image Generation &amp; 20-Point Discriminator</span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Lab 1: Personalized Multi-Attribute Prompting Challenge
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
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              Participant: <span className="text-white font-semibold">{activeAssignment.studentName || "Guest"}</span> | Puzzle Set: <span className="text-cyan-300 font-semibold">{activeAssignment.puzzleKey || rollNumber}</span>
            </div>
            <h3 className="text-base font-bold text-cyan-300 mt-1 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              Assigned Theme: {activeAssignment.themeTitle}
            </h3>
          </div>
          <span className="text-[11px] font-mono bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 px-3 py-1 rounded-full">
            20 Verifiable Points (5 Pts Each)
          </span>
        </div>

        {/* Candidate Instructions: What is this & What to do */}
        <div className="bg-slate-900/80 border border-cyan-500/30 rounded-2xl p-4 space-y-3 font-sans shadow-lg copiable-instructions select-text">
          <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
            <Info className="w-4 h-4 text-cyan-400" />
            <span>Candidate Instructions: What is this Lab &amp; What to do</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5 bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl copiable-instructions select-text">
              <span className="font-bold text-cyan-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <span>🔬 What is this?</span>
              </span>
              <p className="text-slate-300 leading-relaxed font-sans copiable-instructions select-text">
                Generative Adversarial Networks (GANs) and modern generative vision models synthesize images from prompts, evaluated by a discriminator. This lab tests your capability to overcome spatial binding and multi-attribute composition limits across a strict 20-point computer vision discriminator checklist.
              </p>
            </div>

            <div className="space-y-1.5 bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl copiable-instructions select-text">
              <span className="font-bold text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <span>🎯 What you have to do:</span>
              </span>
              <ol className="text-slate-300 list-decimal list-inside space-y-1.5 leading-relaxed font-sans copiable-instructions select-text">
                <li><strong>Examine Specifications:</strong> Review your assigned 20 required visual attributes in the dossier below (subject details, environment, lighting, and composition).</li>
                <li><strong>Generate Artwork:</strong> Open any generative AI image tool (Midjourney, DALL-E 3, Bing Image Creator, FLUX, Stable Diffusion, etc.) and write a prompt incorporating all 20 elements.</li>
                <li><strong>Upload &amp; Evaluate:</strong> Save your generated image (PNG/JPG/WebP) and upload it below. Our discriminator will evaluate each attribute (5 pts each, up to 100/100).</li>
                <li><strong>Refine Prompt:</strong> If any attributes were missed, refine your prompt to include them and re-upload.</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-500/20 px-3 py-1.5 rounded-xl font-sans copiable-instructions select-text">
          ⚡ <strong>Anti-Brute-Force Decay Rule:</strong> Repeated image re-prompting is penalized by compound decay: 
          <code className="font-mono text-amber-200 ml-1">Score = round(RawPrecision &times; 0.95^(Attempt - 1))</code>. 
          Your highest score achieved is always safely retained as your personal best.
        </div>

        <AntiAiGuardNotice locationTag="Image Generation Prompt" />

        {/* Anti-AI Watermarked Specification Passage with Border Enclosures & Mid-Word Splits */}
        <AntiAiWatermarkedPassage
          rollNumber={activeAssignment.puzzleKey || rollNumber}
          puzzleKey={activeAssignment.puzzleKey}
          studentName={activeAssignment.studentName}
          themeTitle={activeAssignment.themeTitle}
          assignment={activeAssignment}
        />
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
                <span className="text-[10px] text-slate-500 mt-1">Supports any image generator output</span>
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
                Evaluating 20 Visual Checklist Points...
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
              Discriminator 20-Point Evaluation Breakdown:
            </h4>

            {!evalResult ? (
              errorMsg ? (
                <div className="p-6 text-center bg-red-950/40 border border-red-500/50 rounded-xl space-y-3">
                  <div className="w-10 h-10 rounded-full bg-red-900/60 border border-red-500/60 flex items-center justify-center mx-auto text-red-400 shadow-lg">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="text-xs font-mono font-bold text-red-400 uppercase tracking-wider mb-1">
                      Attempt Submission Invalidated
                    </h5>
                    <p className="font-sans text-xs text-red-200 leading-relaxed max-w-sm mx-auto">
                      {errorMsg}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500 text-xs font-mono border border-slate-800/60 rounded-xl">
                  Upload your generated image on the left and click submit to run the 20-point discriminator inspection.
                </div>
              )
            ) : (
              <div className="space-y-3">
                {evalResult.aiCanaryDetected && (
                  <div className="p-4 bg-red-950/90 border-2 border-red-500 rounded-2xl text-red-200 font-mono text-xs space-y-2.5 shadow-xl shadow-red-950/60">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-bold text-red-400 uppercase tracking-wide text-xs">
                        <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
                        <span>{evalResult.canaryTitle || "AI DETECTION AUDIT: Automated Generation Flagged"}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-red-900 border border-red-700 text-red-100 text-[10px] font-bold">
                        DISQUALIFIED (0/100)
                      </span>
                    </div>
                    <p className="text-[11px] text-red-200 leading-relaxed font-sans">
                      {evalResult.canaryFeedback}
                    </p>
                    {Array.isArray(evalResult.proctoringViolations) && evalResult.proctoringViolations.length > 0 && (
                      <div className="bg-black/50 p-2.5 rounded-lg border border-red-500/30 space-y-1">
                        <div className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">
                          Detected Proctoring Infractions:
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px] text-red-300 font-mono">
                          {evalResult.proctoringViolations.map((v: string, idx: number) => (
                            <li key={idx}>{v}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-3 rounded-xl font-mono text-xs">
                  <span className="text-slate-400">Attempt Score:</span>
                  <div className="text-right">
                    <span className={`text-base font-bold ${evalResult.score >= 80 ? "text-emerald-400" : "text-amber-400"}`}>
                      {evalResult.score} / 100 Pts ({evalResult.passedCount} / 20 Verified)
                    </span>
                    {evalResult.rawPrecision != null && evalResult.rawPrecision !== evalResult.score && (
                      <div className="text-[10px] text-slate-400 font-mono">
                        Raw: {evalResult.rawPrecision} pts &bull; Multiplier: {evalResult.attemptMultiplier || "1.0"} (Attempt #{evalResult.attemptNumber || attempts})
                      </div>
                    )}
                  </div>
                </div>

                {evalResult.passedCount < 20 && (
                  <div className="p-3 bg-amber-950/50 border border-amber-500/40 rounded-xl text-amber-200 text-xs font-sans space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-amber-300">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Verification Incomplete ({20 - evalResult.passedCount} Elements Missing / Unverified)</span>
                    </div>
                    <p className="text-[11px] text-amber-200/90 leading-relaxed font-mono">
                      Some required scene elements are missing or non-compliant in this attempt. Re-read the assigned prompt specification carefully, verify every detail, and re-attempt.
                    </p>
                  </div>
                )}

                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {evalResult.checks?.map((c: any, i: number) => (
                    c.passed ? (
                      <div key={c.id || i} className="p-2 rounded-xl border border-emerald-900/40 bg-emerald-950/20 text-xs font-mono">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-semibold text-white truncate max-w-[280px]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </div>
                          <span className="text-emerald-400 font-bold shrink-0 ml-2">
                            +{c.score} pts
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 pl-5">{c.feedback}</div>
                      </div>
                    ) : (
                      <div key={c.id || i} className="p-2 rounded-xl border border-slate-800/80 bg-slate-900/40 text-xs font-mono relative overflow-hidden select-none">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-400 truncate max-w-[280px]">
                            <span className="w-2 h-2 rounded-full bg-slate-600 shrink-0" />
                            <span className="truncate filter blur-[4.5px] select-none pointer-events-none text-slate-500">
                              {c.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/60 font-mono shrink-0 ml-2">
                            Unverified
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-600 mt-0.5 pl-3.5 filter blur-[4.5px] select-none pointer-events-none">
                          {c.feedback || "Constraint unverified or omitted in synthesized artwork"}
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>

          {evalResult && (
            <button
              onClick={handleResetForReattempt}
              className="w-full mt-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer font-mono"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-Prompt Image &amp; Reattempt Lab 1
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
