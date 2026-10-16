"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, AlertTriangle, RefreshCw, Users, Award, Clock, Laptop, Lock } from "lucide-react";

export default function AdminDashboard() {
  const [passkey, setPasskey] = useState("dtu-instructor-2026");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchStudents = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/admin?key=${encodeURIComponent(passkey)}`);
      const data = await res.json();
      if (res.ok) {
        setIsAuthenticated(true);
        setStudents(data.students || []);
        setLastUpdated(new Date().toLocaleTimeString());
        setAuthError(null);
      } else {
        setAuthError(data.error || "Authentication failed");
      }
    } catch {
      setAuthError("Failed to reach server");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (isAuthenticated) {
      fetchStudents();
      interval = setInterval(fetchStudents, 3500); // Live poll every 3.5s
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Admin Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500/50 flex items-center justify-center text-purple-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                DTU IT429 • Instructor Live Proctoring Console
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Real-Time Monitoring • 15 Concurrent Seats • Device &amp; Integrity Tracking
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-3">
              <div className="text-xs font-mono text-slate-400">
                Last synced: <span className="text-slate-200">{lastUpdated || "Connecting..."}</span>
              </div>
              <button
                onClick={fetchStudents}
                disabled={isRefreshing}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 rounded-lg flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-purple-400" : ""}`} />
                Refresh
              </button>
            </div>
          )}
        </div>

        {!isAuthenticated ? (
          /* Instructor Login */
          <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl mt-12 text-center">
            <div className="w-12 h-12 rounded-full bg-purple-950/60 border border-purple-500/40 text-purple-400 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Faculty Authentication</h2>
            <p className="text-xs text-slate-400 mb-6">
              Enter the instructor passcode to access live student telemetry.
            </p>

            {authError && (
              <div className="bg-red-950/60 border border-red-500/50 text-red-300 text-xs p-3 rounded-lg mb-4 font-mono">
                {authError}
              </div>
            )}

            <div className="space-y-4">
              <input
                type="password"
                placeholder="Passcode (Default: dtu-instructor-2026)"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={fetchStudents}
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition"
              >
                Access Live Dashboard
              </button>
            </div>
          </div>
        ) : (
          /* Real-Time Live Student Grid */
          <div className="space-y-6">
            {/* Summary Counters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
                <Users className="w-8 h-8 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Active Students:</div>
                  <div className="text-xl font-bold text-white">{students.length} / 15</div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
                <Award className="w-8 h-8 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Completed (100 pts):</div>
                  <div className="text-xl font-bold text-amber-300">
                    {students.filter((s) => s.score === 100).length}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-red-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Security Flags:</div>
                  <div className="text-xl font-bold text-red-400">
                    {students.filter((s) => s.isFlagged).length}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
                <Clock className="w-8 h-8 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Average Score:</div>
                  <div className="text-xl font-bold text-emerald-300">
                    {students.length
                      ? Math.round(students.reduce((acc, curr) => acc + curr.score, 0) / students.length)
                      : 0}
                    {" "}pts
                  </div>
                </div>
              </div>
            </div>

            {/* Students Table */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/80 font-mono text-slate-400">
                      <th className="p-3.5">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5">Session / Device</th>
                      <th className="p-3.5">IP Address</th>
                      <th className="p-3.5 text-center">P1 (Top-K/P)</th>
                      <th className="p-3.5 text-center">P2 (GAN)</th>
                      <th className="p-3.5 text-center">P3 (VAE)</th>
                      <th className="p-3.5 text-center">P4 (Prompt)</th>
                      <th className="p-3.5 text-right">Score</th>
                      <th className="p-3.5 text-center">Strikes</th>
                      <th className="p-3.5 text-center">Integrity Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono">
                    {students.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="p-8 text-center text-slate-500">
                          No active student sessions registered yet.
                        </td>
                      </tr>
                    ) : (
                      students.map((st) => (
                        <tr
                          key={st.rollNumber}
                          className={`hover:bg-slate-800/40 transition ${
                            st.isFlagged ? "bg-red-950/20" : ""
                          }`}
                        >
                          <td className="p-3.5 font-bold text-cyan-300">{st.rollNumber}</td>
                          <td className="p-3.5 text-slate-200 font-sans font-medium">{st.studentName}</td>
                          <td className="p-3.5 text-[11px] text-slate-400">{st.deviceId}</td>
                          <td className="p-3.5 text-[11px] text-slate-400">{st.ipAddress}</td>

                          {/* P1 Badge */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.puzzleProgress?.p1Completed
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.puzzleProgress?.p1Completed ? "✓ 25" : "—"}
                            </span>
                          </td>

                          {/* P2 Badge */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.puzzleProgress?.p2Completed
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.puzzleProgress?.p2Completed ? "✓ 25" : "—"}
                            </span>
                          </td>

                          {/* P3 Badge */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.puzzleProgress?.p3Completed
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.puzzleProgress?.p3Completed ? "✓ 25" : "—"}
                            </span>
                          </td>

                          {/* P4 Badge */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.puzzleProgress?.p4Completed
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.puzzleProgress?.p4Completed ? "✓ 25" : "—"}
                            </span>
                          </td>

                          {/* Total Score */}
                          <td className="p-3.5 text-right font-bold text-amber-300 text-sm">
                            {st.score} / 100
                          </td>

                          {/* Focus Strikes */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] ${
                                st.strikes > 0 ? "bg-red-950 text-red-400 font-bold" : "text-slate-500"
                              }`}
                            >
                              {st.strikes}
                            </span>
                          </td>

                          {/* Flag Status */}
                          <td className="p-3.5 text-center">
                            {st.isFlagged ? (
                              <span
                                title={st.flagReason}
                                className="px-2 py-0.5 rounded bg-red-900/80 text-red-200 border border-red-700 text-[10px] font-bold cursor-help"
                              >
                                ⚠️ FLAGGED
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 text-[10px]">
                                Verified
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
