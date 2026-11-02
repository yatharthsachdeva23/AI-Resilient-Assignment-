"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, AlertTriangle, RefreshCw, Users, Award, Clock, Camera, CheckCircle2, XCircle, Trash2, Unlock, Activity, LogIn, LogOut } from "lucide-react";

export default function AdminDashboard() {
  const [passkey, setPasskey] = useState("dtu-instructor-2026");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isClearingLocks, setIsClearingLocks] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);

  const fetchStudents = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/admin?key=${encodeURIComponent(passkey)}`);
      const data = await res.json();
      if (res.ok) {
        setIsAuthenticated(true);
        setStudents(data.students || []);
        setAccessLogs(data.accessLogs || []);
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

  const handleClearLocks = async () => {
    if (!window.confirm("Release all hardware device and IP locks? This allows any candidate to log in without erasing their test scores.")) {
      return;
    }
    setIsClearingLocks(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: passkey, action: "clear_locks" }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Success: All device and IP locks have been released.");
        fetchStudents();
      } else {
        alert(data.error || "Failed to clear locks");
      }
    } catch {
      alert("Network error while trying to clear locks");
    } finally {
      setIsClearingLocks(false);
    }
  };

  const handleResetAll = async () => {
    if (!window.confirm("CONFIRMATION: This will permanently wipe all student submissions, test attempt history, and photos from the database. Proceed?")) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await fetch(`/api/admin?key=${encodeURIComponent(passkey)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        alert("Success: All student attempt histories have been wiped clean.");
        setStudents([]);
        fetchStudents();
      } else {
        alert(data.error || "Failed to purge database records");
      }
    } catch {
      alert("Network error while trying to purge records");
    } finally {
      setIsResetting(false);
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (isAuthenticated) {
      fetchStudents();
      interval = setInterval(fetchStudents, 3500);
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500/50 flex items-center justify-center text-purple-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                DTU IT429 &bull; Faculty Telemetry Console
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Real-Time Telemetry &bull; Identity Photos &bull; Multi-Lab Scoring &bull; 15 Seats
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-3">
              <div className="text-xs font-mono text-slate-400">
                Synced: <span className="text-slate-200">{lastUpdated || "Connecting..."}</span>
              </div>
              <button
                onClick={fetchStudents}
                disabled={isRefreshing || isResetting}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-purple-400" : ""}`} />
                Refresh
              </button>

              <button
                onClick={handleClearLocks}
                disabled={isClearingLocks || isRefreshing || isResetting}
                className="px-3 py-1.5 bg-amber-950/60 hover:bg-amber-900 border border-amber-800/80 text-xs font-mono text-amber-300 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                title="Release all hardware device and IP bindings without erasing student scores"
              >
                <Unlock className={`w-3.5 h-3.5 ${isClearingLocks ? "animate-spin text-amber-400" : "text-amber-400"}`} />
                {isClearingLocks ? "Releasing Locks..." : "Clear Locks Only"}
              </button>

              <button
                onClick={handleResetAll}
                disabled={isResetting || isRefreshing}
                className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900 border border-red-800/80 text-xs font-mono text-red-300 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                title="Permanently wipe all test attempts and student sessions"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                {isResetting ? "Purging..." : "Purge All Attempt History"}
              </button>
            </div>
          )}
        </div>

        {!isAuthenticated ? (
          /* Instructor Authentication */
          <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl mt-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-500/40 text-purple-400 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Faculty Telemetry Access</h2>
            <p className="text-xs text-slate-400 mb-6">Enter instructor passcode to access live student records.</p>

            {authError && (
              <div className="bg-red-950/60 border border-red-500/50 text-red-300 text-xs p-3 rounded-xl mb-4 font-mono">
                {authError}
              </div>
            )}

            <div className="space-y-4">
              <input
                type="password"
                placeholder="Passcode (dtu-instructor-2026)"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={fetchStudents}
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-lg shadow-purple-950"
              >
                Access Live Telemetry
              </button>
            </div>
          </div>
        ) : (
          /* Live Dashboard */
          <div className="space-y-6">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <Users className="w-8 h-8 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Active Students:</div>
                  <div className="text-xl font-bold text-white">{students.length} / 15</div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <Award className="w-8 h-8 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Class Average:</div>
                  <div className="text-xl font-bold text-amber-300">
                    {students.length
                      ? Math.round(students.reduce((a, s) => a + (s.overallScore || 0), 0) / students.length)
                      : 0}{" "}
                    / 100
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">All 3 Labs Attempted:</div>
                  <div className="text-xl font-bold text-emerald-300">
                    {students.filter((s) => s.ganAttempted && s.vaeAttempted && s.lstmAttempted).length}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-red-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Flagged Incidents:</div>
                  <div className="text-xl font-bold text-red-400">
                    {students.filter((s) => s.isFlagged).length}
                  </div>
                </div>
              </div>
            </div>

            {/* Students Table */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/80 font-mono text-slate-400">
                      <th className="p-3.5 text-center">Photo</th>
                      <th className="p-3.5">Roll Number</th>
                      <th className="p-3.5">Student Name</th>
                      <th className="p-3.5 text-center">Lab 1 (GAN)</th>
                      <th className="p-3.5 text-center">Lab 2 (VAE)</th>
                      <th className="p-3.5 text-center">Lab 3 (LSTM)</th>
                      <th className="p-3.5 text-right">Composite Best</th>
                      <th className="p-3.5 text-center">Integrity Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono">
                    {students.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500">
                          No active student sessions registered yet.
                        </td>
                      </tr>
                    ) : (
                      students.map((st) => (
                        <tr
                          key={st.rollNumber}
                          className={`hover:bg-slate-800/40 transition ${st.isFlagged ? "bg-red-950/20" : ""}`}
                        >
                          {/* Photo Avatar */}
                          <td className="p-3.5 text-center">
                            {st.photoBase64 ? (
                              <button
                                onClick={() => setZoomedPhoto(st.photoBase64)}
                                className="w-9 h-9 rounded-full border border-cyan-500/60 overflow-hidden inline-block cursor-pointer hover:scale-110 transition shadow"
                              >
                                <img src={st.photoBase64} alt="Snapshot" className="w-full h-full object-cover" />
                              </button>
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center mx-auto text-[10px]">
                                <Camera className="w-3.5 h-3.5" />
                              </div>
                            )}
                          </td>

                          <td className="p-3.5 font-bold text-cyan-300">{st.rollNumber}</td>
                          <td className="p-3.5 text-slate-200 font-sans font-medium">{st.studentName}</td>

                          {/* GAN Lab */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.ganAttempted
                                  ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.ganAttempted ? `${st.ganScore} pts (${st.ganAttempts}x)` : "—"}
                            </span>
                          </td>

                          {/* VAE Lab */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.vaeAttempted
                                  ? "bg-purple-950 text-purple-300 border border-purple-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.vaeAttempted ? `${st.vaeScore} pts (${st.vaeAttempts}x)` : "—"}
                            </span>
                          </td>

                          {/* LSTM Lab */}
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                st.lstmAttempted
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {st.lstmAttempted ? `${st.lstmScore} pts (${st.lstmAttempts}x)` : "—"}
                            </span>
                          </td>

                          {/* Overall Best */}
                          <td className="p-3.5 text-right font-bold text-amber-300 text-sm">
                            {st.overallScore || 0} / 100
                          </td>

                          {/* Integrity */}
                          <td className="p-3.5 text-center">
                            {st.isFlagged ? (
                              <span
                                title={st.flagReason}
                                className="px-2 py-0.5 rounded bg-red-900/80 text-red-200 border border-red-700 text-[10px] font-bold cursor-help"
                              >
                                &bull; FLAGGED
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

            {/* Live Access & Telemetry Logs */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white font-mono">
                    Entry & Exit Access Telemetry Logs
                  </h3>
                  <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2 py-0.5 rounded-full font-mono">
                    {accessLogs.length} Events Logged
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  Real-Time Audit Stream
                </span>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 font-mono text-slate-400">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3 text-center">Event</th>
                      <th className="p-3">Roll Number</th>
                      <th className="p-3">Candidate Name</th>
                      <th className="p-3 font-mono">Device ID</th>
                      <th className="p-3 font-mono">IP Address</th>
                      <th className="p-3">Session Activity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 font-mono">
                    {accessLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          No entry or exit access events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      accessLogs.map((log: any) => (
                        <tr key={log.id} className="hover:bg-slate-800/30 transition">
                          <td className="p-3 text-slate-400 whitespace-nowrap text-[11px]">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            {log.eventType === "ENTRY" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 text-[10px] font-bold">
                                <LogIn className="w-3 h-3" /> ENTRY
                              </span>
                            ) : log.eventType === "EXIT" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/80 text-[10px] font-bold">
                                <LogOut className="w-3 h-3" /> EXIT
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 text-[10px] font-bold">
                                {log.eventType}
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-bold text-cyan-300">{log.rollNumber}</td>
                          <td className="p-3 text-slate-200 font-sans">{log.studentName}</td>
                          <td className="p-3 text-[11px] text-slate-400 max-w-[150px] truncate" title={log.deviceId}>
                            {log.deviceId}
                          </td>
                          <td className="p-3 text-[11px] text-slate-300">
                            {log.ipAddress}
                          </td>
                          <td className="p-3 text-[11px] text-slate-400 max-w-[220px] truncate" title={log.details || log.userAgent}>
                            {log.details || log.userAgent}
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

        {/* Zoomed Photo Modal */}
        {zoomedPhoto && (
          <div
            onClick={() => setZoomedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl max-w-sm w-full text-center shadow-2xl">
              <h4 className="text-xs font-mono text-slate-400 mb-2">Verified Identity Snapshot</h4>
              <img src={zoomedPhoto} alt="Snapshot Enlarged" className="w-full aspect-[4/3] object-cover rounded-2xl border border-slate-700 mb-3" />
              <button
                onClick={() => setZoomedPhoto(null)}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 rounded-xl"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
