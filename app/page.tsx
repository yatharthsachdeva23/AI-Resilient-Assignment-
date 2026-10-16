"use client";

import React, { useState, useEffect } from "react";
import LaptopGuard from "@/components/LaptopGuard";
import AntiAiBanner from "@/components/AntiAiBanner";
import FocusMonitor from "@/components/FocusMonitor";
import Puzzle1Sampling from "@/components/puzzles/Puzzle1Sampling";
import Puzzle2GanStabilizer from "@/components/puzzles/Puzzle2GanStabilizer";
import Puzzle3VaeLatent from "@/components/puzzles/Puzzle3VaeLatent";
import Puzzle4PromptArena from "@/components/puzzles/Puzzle4PromptArena";
import { GraduationCap, Award, Timer, Shield, CheckCircle, ChevronRight, User } from "lucide-react";

export default function StudentPortal() {
  const [rollNumber, setRollNumber] = useState("");
  const [studentName, setStudentName] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [sessionActive, setSessionActive] = useState(false);
  const [puzzleParams, setPuzzleParams] = useState<any>(null);
  const [studentProgress, setStudentProgress] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"p1" | "p2" | "p3" | "p4">("p1");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Initialize or retrieve unique software device ID from localStorage (Zero biometric sensor required)
  useEffect(() => {
    let savedId = localStorage.getItem("dtu_laptop_device_id");
    if (!savedId) {
      savedId = "laptop_" + Math.random().toString(36).substring(2, 10);
      localStorage.setItem("dtu_laptop_device_id", savedId);
    }
    setDeviceId(savedId);

    // Restore existing session if present
    const savedRoll = localStorage.getItem("dtu_saved_roll");
    const savedName = localStorage.getItem("dtu_saved_name");
    if (savedRoll && savedName) {
      setRollNumber(savedRoll);
      setStudentName(savedName);
      reconnectSession(savedRoll, savedName, savedId);
    }
  }, []);

  // Timer counter
  useEffect(() => {
    let timer: any = null;
    if (sessionActive && !studentProgress?.completedAt) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [sessionActive, studentProgress]);

  const reconnectSession = async (roll: string, name: string, devId: string) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber: roll,
          studentName: name,
          deviceId: devId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSessionActive(true);
        setPuzzleParams(data.puzzleParams);
        setStudentProgress(data.student);
      }
    } catch {
      // Ignored on reconnect
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim() || !studentName.trim() || !deviceId) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber: rollNumber.trim().toUpperCase(),
          studentName: studentName.trim(),
          deviceId,
        }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("dtu_saved_roll", rollNumber.trim().toUpperCase());
        localStorage.setItem("dtu_saved_name", studentName.trim());
        setSessionActive(true);
        setPuzzleParams(data.puzzleParams);
        setStudentProgress(data.student);
      } else {
        setErrorMsg(data.error || "Failed to initialize exam session.");
      }
    } catch {
      setErrorMsg("Network connection error. Ensure the server is running.");
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProgress = async () => {
    try {
      const res = await fetch(`/api/session?rollNumber=${encodeURIComponent(rollNumber)}`);
      const data = await res.json();
      if (data.student) {
        setStudentProgress(data.student);
        if (data.student.score === 100) {
          import("canvas-confetti").then((m) => {
            const confetti = m.default;
            if (typeof confetti === "function") {
              confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
              });
            }
          }).catch(() => {});
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <LaptopGuard>
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans select-none">
        {/* Anti-AI Banner across the top with visual and DOM defenses */}
        <AntiAiBanner rollNumber={rollNumber} />

        {/* Global Navigation Header */}
        <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-950">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-wide text-white">DELHI TECHNOLOGICAL UNIVERSITY</span>
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800/70 font-mono px-2 py-0.5 rounded">
                  B.Tech IT429
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">Generative AI • Practical Assignment Evaluation</p>
            </div>
          </div>

          {sessionActive && (
            <div className="flex items-center gap-4">
              <FocusMonitor rollNumber={rollNumber} />

              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300">
                <Timer className="w-4 h-4 text-cyan-400" />
                <span>Elapsed:</span>
                <span className="font-bold text-white">{formatTimer(elapsedSeconds)}</span>
              </div>

              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono">
                <Award className="w-4 h-4 text-amber-400" />
                <span className="text-slate-400">Score:</span>
                <span className="font-bold text-amber-300 text-sm">{studentProgress?.score || 0} / 100</span>
              </div>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto p-6 flex flex-col justify-center">
          {!sessionActive ? (
            /* Student Registration & Laptop Session Binding Form */
            <div className="max-w-md w-full mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <Shield className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-white mb-1">Student Exam Authentication</h2>
                <p className="text-xs text-slate-400">
                  Enter your official DTU Roll Number to initialize your unique parameter seed.
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-950/70 border border-red-500/60 text-red-200 text-xs p-3.5 rounded-xl mb-5 font-mono leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleStartExam} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">DTU Roll Number:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2K21/IT/042"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">Full Name:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>

                <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-xl text-[11px] font-mono text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Laptop Session ID:</span>
                    <span className="text-cyan-400">{deviceId || "Generating..."}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Concurrent Capacity:</span>
                    <span className="text-emerald-400">DTU IT Lab (15 Seats Ready)</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !deviceId}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider transition shadow-lg shadow-cyan-950 flex items-center justify-center gap-2"
                >
                  {isLoading ? "Binding Laptop Session..." : "Initialize Assignment"}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            /* Active Assignment Workspace */
            <div className="space-y-6">
              {/* Student Info Bar & Completion Banner */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {studentProgress?.studentName} (<span className="text-cyan-400 font-mono">{studentProgress?.rollNumber}</span>)
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      Session Locked: {studentProgress?.deviceId} • Free Tier Serverless Infrastructure
                    </div>
                  </div>
                </div>

                {studentProgress?.score === 100 && (
                  <div className="bg-emerald-950 border border-emerald-500/50 text-emerald-300 px-4 py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-2 animate-bounce">
                    <Award className="w-4 h-4 text-emerald-400" />
                    <span>ASSIGNMENT COMPLETED (100/100 PTS) • Finished in {studentProgress.timeTakenSeconds}s</span>
                  </div>
                )}
              </div>

              {/* Puzzle Navigation Tabs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { id: "p1", title: "1. Beam Search Maze", key: "p1Completed", unit: "Unit 2 & 4" },
                  { id: "p2", title: "2. StyleGAN Disentangle", key: "p2Completed", unit: "Unit 3" },
                  { id: "p3", title: "3. Mode Collapse Sandbox", key: "p3Completed", unit: "Unit 3" },
                  { id: "p4", title: "4. Adversarial Arena", key: "p4Completed", unit: "Unit 4 & 5" },
                ].map((tab) => {
                  const isDone = studentProgress?.puzzleProgress?.[tab.key];
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                        isActive
                          ? "bg-slate-800 border-cyan-500/60 shadow-lg shadow-cyan-950/40"
                          : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-[10px] font-mono text-slate-400 uppercase">{tab.unit}</div>
                      <div className="text-xs font-bold text-white flex items-center justify-between mt-1">
                        <span>{tab.title}</span>
                        {isDone ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <span className="text-[10px] font-mono text-slate-500">25 pts</span>
                        )}
                      </div>
                      {isActive && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400" />}
                    </button>
                  );
                })}
              </div>

              {/* Active Puzzle Component */}
              <div className="camera-shimmer">
                {activeTab === "p1" && puzzleParams && (
                  <Puzzle1Sampling
                    rollNumber={rollNumber}
                    params={puzzleParams.puzzle1}
                    onSuccess={refreshProgress}
                    isCompleted={!!studentProgress?.puzzleProgress?.p1Completed}
                  />
                )}

                {activeTab === "p2" && puzzleParams && (
                  <Puzzle2GanStabilizer
                    rollNumber={rollNumber}
                    params={puzzleParams.puzzle2}
                    onSuccess={refreshProgress}
                    isCompleted={!!studentProgress?.puzzleProgress?.p2Completed}
                  />
                )}

                {activeTab === "p3" && puzzleParams && (
                  <Puzzle3VaeLatent
                    rollNumber={rollNumber}
                    params={puzzleParams.puzzle3}
                    onSuccess={refreshProgress}
                    isCompleted={!!studentProgress?.puzzleProgress?.p3Completed}
                  />
                )}

                {activeTab === "p4" && puzzleParams && (
                  <Puzzle4PromptArena
                    rollNumber={rollNumber}
                    params={puzzleParams.puzzle4}
                    onSuccess={refreshProgress}
                    isCompleted={!!studentProgress?.puzzleProgress?.p4Completed}
                  />
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </LaptopGuard>
  );
}
