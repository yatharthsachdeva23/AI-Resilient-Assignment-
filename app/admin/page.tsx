"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Users,
  Award,
  Clock,
  Camera,
  CheckCircle2,
  XCircle,
  Trash2,
  Unlock,
  Activity,
  LogIn,
  LogOut,
  Trophy,
  Search,
  Filter,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function AdminDashboard() {
  const [passkey, setPasskey] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [redisInfo, setRedisInfo] = useState<{ connected: boolean; urlHost?: string | null } | null>(null);
  const [activeTab, setActiveTab] = useState<"results" | "logs">("results");
  const [students, setStudents] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isClearingLocks, setIsClearingLocks] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null);

  // Restore authenticated session from sessionStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedKey = sessionStorage.getItem("dtu_admin_passkey");
      const savedAuth = sessionStorage.getItem("dtu_admin_auth");
      if (savedAuth === "true" && savedKey) {
        setPasskey(savedKey);
        setIsAuthenticated(true);
        fetchStudents(savedKey);
      }
    }
  }, []);

  // Logs filters
  const [logFilter, setLogFilter] = useState<"ALL" | "ENTRY" | "EXIT">("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [selectedStudentHistory, setSelectedStudentHistory] = useState<any | null>(null);

  const fetchStudents = async (keyOverride?: string) => {
    const keyToUse = (
      keyOverride ||
      passkey ||
      (typeof window !== "undefined" ? sessionStorage.getItem("dtu_admin_passkey") : "") ||
      ""
    ).trim();

    if (!keyToUse) {
      setAuthError("Please enter the faculty passcode.");
      return;
    }

    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/admin?key=${encodeURIComponent(keyToUse)}&_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
          "x-admin-key": keyToUse,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setIsAuthenticated(true);
        setPasskey(keyToUse);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("dtu_admin_auth", "true");
          sessionStorage.setItem("dtu_admin_passkey", keyToUse);
        }
        setStudents(data.students || []);
        setAccessLogs(data.accessLogs || []);
        if (data.redisInfo) {
          setRedisInfo(data.redisInfo);
        }
        setLastUpdated(new Date().toLocaleTimeString());
        setAuthError(null);
      } else {
        if (res.status === 401 || res.status === 403) {
          setIsAuthenticated(false);
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("dtu_admin_auth");
            sessionStorage.removeItem("dtu_admin_passkey");
          }
        }
        setAuthError(data.error || "Authentication failed. Please verify the passcode.");
      }
    } catch {
      setAuthError("Failed to reach server");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("dtu_admin_auth");
      sessionStorage.removeItem("dtu_admin_passkey");
    }
    setPasskey("");
    setIsAuthenticated(false);
    setStudents([]);
    setAccessLogs([]);
    setAuthError(null);
  };

  const handleClearLocks = async () => {
    if (
      !window.confirm(
        "Release all hardware device and IP locks? This allows any candidate to log in without erasing their test scores."
      )
    ) {
      return;
    }
    const keyToUse = (
      passkey ||
      (typeof window !== "undefined" ? sessionStorage.getItem("dtu_admin_passkey") : "") ||
      ""
    ).trim();
    setIsClearingLocks(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": keyToUse,
        },
        body: JSON.stringify({ key: keyToUse, action: "clear_locks" }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Success: All device and IP locks have been released.");
        fetchStudents(keyToUse);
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
    if (
      !window.confirm(
        "CONFIRMATION: This will permanently wipe all student submissions, test attempt history, and photos from the database. Proceed?"
      )
    ) {
      return;
    }
    const keyToUse = (
      passkey ||
      (typeof window !== "undefined" ? sessionStorage.getItem("dtu_admin_passkey") : "") ||
      ""
    ).trim();
    setIsResetting(true);
    try {
      const res = await fetch(`/api/admin?key=${encodeURIComponent(keyToUse)}`, {
        method: "DELETE",
        headers: { "x-admin-key": keyToUse },
      });
      const data = await res.json();
      if (res.ok) {
        alert("Success: All student attempt histories have been wiped clean.");
        setStudents([]);
        setAccessLogs([]);
        fetchStudents(keyToUse);
      } else {
        alert(data.error || "Failed to purge database records");
      }
    } catch {
      alert("Network error while trying to purge records");
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteStudent = async (rollNumber: string) => {
    if (
      !window.confirm(
        `Wipe record and attempt history for ${rollNumber}? This will allow the student to start fresh with a new photo and session.`
      )
    ) {
      return;
    }
    const keyToUse = (
      passkey ||
      (typeof window !== "undefined" ? sessionStorage.getItem("dtu_admin_passkey") : "") ||
      ""
    ).trim();
    try {
      const res = await fetch(
        `/api/admin?key=${encodeURIComponent(keyToUse)}&rollNumber=${encodeURIComponent(rollNumber)}`,
        {
          method: "DELETE",
          headers: { "x-admin-key": keyToUse },
        }
      );
      const data = await res.json();
      if (res.ok) {
        alert(data.message || `Record for ${rollNumber} has been reset.`);
        fetchStudents(keyToUse);
      } else {
        alert(data.error || "Failed to reset student record.");
      }
    } catch {
      alert("Network error while trying to reset student record.");
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (isAuthenticated && passkey) {
      interval = setInterval(() => fetchStudents(), 4000);
    }
    return () => clearInterval(interval);
  }, [isAuthenticated, passkey]);

  // Sort students: active attempts with scores first (descending), then pending students alphabetically
  const hasAttempted = (s: any) =>
    (s.overallScore || 0) > 0 ||
    (s.history && s.history.length > 0) ||
    s.ganAttempted ||
    s.vaeAttempted ||
    s.lstmAttempted;

  const sortedStudents = [...students].sort((a, b) => {
    const aAttempted = hasAttempted(a);
    const bAttempted = hasAttempted(b);
    if (aAttempted && !bAttempted) return -1;
    if (!aAttempted && bAttempted) return 1;
    if (aAttempted && bAttempted) {
      return (b.overallScore || 0) - (a.overallScore || 0);
    }
    return a.rollNumber.localeCompare(b.rollNumber);
  });

  const officialStudents = students.filter(
    (s) => !s.rollNumber.includes("TEST") && !s.rollNumber.includes("99")
  );
  const testStudents = students.filter(
    (s) => s.rollNumber.includes("TEST") || s.rollNumber.includes("99")
  );
  const attemptedList = students.filter(hasAttempted);

  // Filter access logs
  const filteredLogs = accessLogs.filter((log) => {
    if (logFilter !== "ALL" && log.eventType !== logFilter) return false;
    if (logSearch.trim()) {
      const query = logSearch.toLowerCase();
      const roll = (log.rollNumber || "").toLowerCase();
      const name = (log.studentName || "").toLowerCase();
      const dev = (log.deviceId || "").toLowerCase();
      const ip = (log.ipAddress || "").toLowerCase();
      return (
        roll.includes(query) ||
        name.includes(query) ||
        dev.includes(query) ||
        ip.includes(query)
      );
    }
    return true;
  });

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
                DTU IT429 &bull; Faculty Telemetry &amp; Leaderboard Console
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Real-Time Telemetry &bull; Identity Photos &bull; Multi-Lab Scoring &bull; 15 DTU Candidates
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <div className="flex flex-wrap items-center gap-3">
              {/* Redis Connection Badge */}
              {redisInfo && (
                redisInfo.connected ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/80 border border-emerald-800 text-[11px] font-mono text-emerald-300 rounded-lg">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Upstash Redis: Online ({redisInfo.urlHost || "Connected"})</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/80 border border-amber-800 text-[11px] font-mono text-amber-300 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>DB: In-Memory (Redis Not Connected)</span>
                  </div>
                )
              )}

              <div className="flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Synced:</span>
                <span className="text-slate-200">{lastUpdated || "Connecting..."}</span>
              </div>

              <button
                onClick={() => fetchStudents()}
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

              <button
                onClick={handleSignOut}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-400 hover:text-red-400 rounded-lg flex items-center gap-1 transition cursor-pointer"
                title="Sign out of Faculty Console"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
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

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchStudents();
              }}
              className="space-y-4"
            >
              <input
                type="password"
                placeholder="Enter Faculty Passcode..."
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                autoFocus
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                disabled={isRefreshing || !passkey.trim()}
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-lg shadow-purple-950 flex items-center justify-center gap-2"
              >
                {isRefreshing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <span>Access Live Telemetry</span>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Live Dashboard */
          <div className="space-y-6">
            {/* Redis Connection Warning Banner */}
            {redisInfo && !redisInfo.connected && (
              <div className="bg-amber-950/70 border border-amber-500/80 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-amber-200 shadow-xl">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <strong className="text-amber-300 block">Upstash Redis Not Connected to Vercel Deployment</strong>
                    <span className="text-slate-300">
                      Telemetry and exam scores are currently operating in temporary serverless in-memory mode. Submissions from one candidate lambda may not appear in the admin console lambda until Upstash is linked.
                    </span>
                  </div>
                </div>
                <span className="bg-amber-900/60 border border-amber-700/60 text-amber-200 px-3 py-1 rounded-lg text-[11px]">
                  Add UPSTASH_REDIS_REST_URL in Vercel
                </span>
              </div>
            )}

            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <Users className="w-8 h-8 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Enrolled Students:</div>
                  <div className="text-xl font-bold text-white">
                    {officialStudents.length}{" "}
                    <span className="text-xs text-slate-400 font-normal">
                      (+{testStudents.length} test)
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <Award className="w-8 h-8 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Class Average:</div>
                  <div className="text-xl font-bold text-amber-300">
                    {attemptedList.length > 0
                      ? `${Math.round(
                          attemptedList.reduce((a, s) => a + (s.overallScore || 0), 0) /
                            attemptedList.length
                        )} / 100`
                      : "No attempts yet"}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-slate-400">Completed All 3 Labs:</div>
                  <div className="text-xl font-bold text-emerald-300">
                    {
                      students.filter(
                        (s) => s.ganAttempted && s.vaeAttempted && s.lstmAttempted
                      ).length
                    }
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

            {/* Section Tabs: Results & Leaderboard vs Access Telemetry Logs */}
            <div className="flex border-b border-slate-800 gap-4">
              <button
                onClick={() => setActiveTab("results")}
                className={`pb-3 px-2 font-mono text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                  activeTab === "results"
                    ? "border-amber-400 text-amber-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Results &amp; Leaderboard</span>
                <span className="text-[10px] bg-amber-950/80 border border-amber-800/80 text-amber-300 px-2 py-0.5 rounded-full">
                  {students.length} Candidates
                </span>
              </button>

              <button
                onClick={() => setActiveTab("logs")}
                className={`pb-3 px-2 font-mono text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                  activeTab === "logs"
                    ? "border-cyan-400 text-cyan-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Access &amp; Telemetry Logs</span>
                <span className="text-[10px] bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 px-2 py-0.5 rounded-full">
                  {accessLogs.length} Events
                </span>
              </button>
            </div>

            {/* TAB 1: RESULTS & LEADERBOARD */}
            {activeTab === "results" && (
              <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-bold text-white font-mono">
                      Examination Leaderboard (Ranked by Overall Score)
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Live Score Updates Across Lab 1, Lab 2, &amp; Lab 3
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/80 font-mono text-slate-400">
                        <th className="p-3.5 text-center">Rank</th>
                        <th className="p-3.5 text-center">Photo</th>
                        <th className="p-3.5">Roll Number</th>
                        <th className="p-3.5">Student Name</th>
                        <th className="p-3.5 text-center">Lab 1 (GAN)</th>
                        <th className="p-3.5 text-center">Lab 2 (VAE)</th>
                        <th className="p-3.5 text-center">Lab 3 (LSTM)</th>
                        <th className="p-3.5 text-center font-bold text-amber-300">Composite Score</th>
                        <th className="p-3.5 text-center">Integrity</th>
                        <th className="p-3.5 text-center">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      {sortedStudents.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="p-8 text-center text-slate-500">
                            No student sessions or exam submissions registered yet.
                          </td>
                        </tr>
                      ) : (
                        sortedStudents.map((st, idx) => (
                          <React.Fragment key={st.rollNumber}>
                            <tr
                              className={`hover:bg-slate-800/40 transition ${
                                st.isFlagged ? "bg-red-950/20" : ""
                              }`}
                            >
                              {/* Leaderboard Rank */}
                              <td className="p-3.5 text-center font-bold">
                                {hasAttempted(st) ? (
                                  (() => {
                                    const rankIdx = attemptedList.findIndex(
                                      (a) => a.rollNumber === st.rollNumber
                                    );
                                    if (rankIdx === 0) {
                                      return (
                                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm">
                                          🥇
                                        </span>
                                      );
                                    }
                                    if (rankIdx === 1) {
                                      return (
                                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-400/20 text-slate-300 border border-slate-400/50 shadow-sm">
                                          🥈
                                        </span>
                                      );
                                    }
                                    if (rankIdx === 2) {
                                      return (
                                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700/20 text-amber-500 border border-amber-700/50 shadow-sm">
                                          🥉
                                        </span>
                                      );
                                    }
                                    return (
                                      <span className="text-slate-400 text-xs">
                                        #{rankIdx + 1}
                                      </span>
                                    );
                                  })()
                                ) : (
                                  <span className="text-slate-600 font-mono text-xs">—</span>
                                )}
                              </td>

                              {/* Photo Avatar */}
                              <td className="p-3.5 text-center">
                                {st.photoBase64 ? (
                                  <button
                                    onClick={() =>
                                      setZoomedPhoto({
                                        url: st.photoBase64,
                                        title: `Verified Identity Snapshot • ${st.studentName} (${st.rollNumber})`,
                                      })
                                    }
                                    className="w-9 h-9 rounded-full border border-cyan-500/60 overflow-hidden inline-block cursor-pointer hover:scale-110 transition shadow"
                                    title="View verified snapshot"
                                  >
                                    <img
                                      src={st.photoBase64}
                                      alt="Snapshot"
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center mx-auto text-[10px]">
                                    <Camera className="w-3.5 h-3.5" />
                                  </div>
                                )}
                              </td>

                              <td className="p-3.5 font-bold text-cyan-300">
                                <span>{st.rollNumber}</span>
                                {st.rollNumber.includes("TEST") || st.rollNumber.includes("99") ? (
                                  <span className="ml-1.5 px-1.5 py-0.2 bg-purple-950 text-purple-300 border border-purple-800 text-[9px] rounded">
                                    TEST
                                  </span>
                                ) : null}
                              </td>

                              <td className="p-3.5 text-slate-200 font-sans font-medium">
                                {st.studentName}
                              </td>

                              {/* Lab 1 (GAN) */}
                              <td className="p-3.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                    st.ganAttempted
                                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
                                      : "bg-slate-800 text-slate-500"
                                  }`}
                                >
                                  {st.ganAttempted ? `${st.ganScore} pts` : "—"}
                                </span>
                                {st.ganAttempts > 0 && (
                                  <div className="text-[9px] text-slate-500 mt-0.5">
                                    {st.ganAttempts} attempt{st.ganAttempts > 1 ? "s" : ""}
                                  </div>
                                )}
                                {st.lab1ImageBase64 && (
                                  <button
                                    onClick={() =>
                                      setZoomedPhoto({
                                        url: st.lab1ImageBase64,
                                        title: `Lab 1 Generated Artwork • ${st.studentName} (${st.rollNumber})`,
                                      })
                                    }
                                    className="mt-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/60 text-[10px] cursor-pointer transition shadow"
                                    title="View student submitted Lab 1 generative artwork"
                                  >
                                    <Eye className="w-2.5 h-2.5" />
                                    <span>Artwork</span>
                                  </button>
                                )}
                              </td>

                              {/* Lab 2 (VAE) */}
                              <td className="p-3.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                    st.vaeAttempted
                                      ? "bg-purple-950 text-purple-300 border border-purple-800"
                                      : "bg-slate-800 text-slate-500"
                                  }`}
                                >
                                  {st.vaeAttempted ? `${st.vaeScore} pts` : "—"}
                                </span>
                                {st.vaeAttempts > 0 && (
                                  <div className="text-[9px] text-slate-500 mt-0.5">
                                    {st.vaeAttempts} attempt{st.vaeAttempts > 1 ? "s" : ""}
                                  </div>
                                )}
                              </td>

                              {/* Lab 3 (LSTM) */}
                              <td className="p-3.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                    st.lstmAttempted
                                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                      : "bg-slate-800 text-slate-500"
                                  }`}
                                >
                                  {st.lstmAttempted ? `${st.lstmScore} pts` : "—"}
                                </span>
                                {st.lstmAttempts > 0 && (
                                  <div className="text-[9px] text-slate-500 mt-0.5">
                                    {st.lstmAttempts} attempt{st.lstmAttempts > 1 ? "s" : ""}
                                  </div>
                                )}
                              </td>

                              {/* Composite Best Score */}
                              <td className="p-3.5 text-center">
                                {hasAttempted(st) ? (
                                  <span
                                    className={`inline-block px-3 py-1 rounded-xl text-sm font-bold ${
                                      (st.overallScore ?? 0) < 0
                                        ? "bg-red-950/80 text-red-300 border border-red-700"
                                        : (st.overallScore || 0) >= 70
                                        ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700"
                                        : (st.overallScore || 0) >= 40
                                        ? "bg-cyan-950/80 text-cyan-300 border border-cyan-700"
                                        : "bg-slate-800 text-slate-400"
                                    }`}
                                  >
                                    {st.overallScore || 0} / 100
                                  </span>
                                ) : (
                                  <span className="text-slate-500 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900/60 border border-slate-800">
                                    Not Attempted
                                  </span>
                                )}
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

                              {/* History / Details Toggle & Reset Control */}
                              <td className="p-3.5 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      setSelectedStudentHistory(
                                        selectedStudentHistory === st.rollNumber
                                          ? null
                                          : st.rollNumber
                                      )
                                    }
                                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] transition cursor-pointer flex items-center gap-1"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Quiz Log</span>
                                    {selectedStudentHistory === st.rollNumber ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStudent(st.rollNumber)}
                                    className="p-1 bg-slate-900 hover:bg-red-950/80 text-slate-500 hover:text-red-400 border border-slate-800 hover:border-red-800 rounded transition cursor-pointer"
                                    title={`Reset record and wipe test attempts for ${st.rollNumber}`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded Attempt Breakdown */}
                            {selectedStudentHistory === st.rollNumber && (
                              <tr className="bg-slate-950/90">
                                <td colSpan={10} className="p-4 border-b border-slate-800">
                                  <div className="space-y-2 text-xs">
                                    <div className="font-bold text-slate-300 flex items-center justify-between">
                                      <span>
                                        Full Attempt Breakdown for {st.studentName} ({st.rollNumber}):
                                      </span>
                                      <span className="text-[11px] text-slate-400">
                                        Started: {new Date(st.startedAt).toLocaleString()} &bull; IP: {st.ipAddress} &bull; Device: {st.deviceId}
                                      </span>
                                    </div>

                                    {st.history && st.history.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                                        {st.history.map((att: any, aIdx: number) => (
                                          <div
                                            key={aIdx}
                                            className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl font-mono text-[11px] space-y-1"
                                          >
                                            <div className="flex justify-between items-center">
                                              <span className="uppercase font-bold text-cyan-300">
                                                Lab {att.component.toUpperCase()}
                                              </span>
                                              <span className="font-bold text-amber-300">
                                                Score: {att.score} Pts
                                              </span>
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                              {new Date(att.timestamp).toLocaleTimeString()}
                                            </div>
                                            {att.component === "gan" && (att.details?.submittedImageBase64 || st.lab1ImageBase64) && (
                                              <div className="pt-1.5 flex items-center justify-between border-t border-slate-800/80">
                                                <span className="text-[10px] text-slate-400">Submitted Artwork:</span>
                                                <button
                                                  onClick={() =>
                                                    setZoomedPhoto({
                                                      url: att.details?.submittedImageBase64 || st.lab1ImageBase64,
                                                      title: `Lab 1 Generated Artwork • Score: ${att.score} Pts • ${st.studentName} (${st.rollNumber})`,
                                                    })
                                                  }
                                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-[10px] cursor-pointer transition shadow"
                                                >
                                                  <Eye className="w-2.5 h-2.5" />
                                                  <span>View Image</span>
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-slate-500 italic py-1">
                                        No individual quiz submissions logged yet for this candidate.
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: ACCESS & TELEMETRY LOGS */}
            {activeTab === "logs" && (
              <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl space-y-4">
                {/* Search & Event Filters Toolbar */}
                <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-bold text-white font-mono">
                      Entry &amp; Exit Access Telemetry Logs
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Event Filter Pills */}
                    <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-mono">
                      <button
                        onClick={() => setLogFilter("ALL")}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                          logFilter === "ALL"
                            ? "bg-purple-600 text-white font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        All ({accessLogs.length})
                      </button>
                      <button
                        onClick={() => setLogFilter("ENTRY")}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                          logFilter === "ENTRY"
                            ? "bg-emerald-600 text-white font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        <LogIn className="w-3 h-3" /> Entry
                      </button>
                      <button
                        onClick={() => setLogFilter("EXIT")}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                          logFilter === "EXIT"
                            ? "bg-amber-600 text-white font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        <LogOut className="w-3 h-3" /> Exit
                      </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search roll, name, IP, or device..."
                        value={logSearch}
                        onChange={(e) => setLogSearch(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-[600px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 font-mono text-slate-400 z-10">
                      <tr>
                        <th className="p-3">Timestamp</th>
                        <th className="p-3 text-center">Event Type</th>
                        <th className="p-3">Roll Number</th>
                        <th className="p-3">Candidate Name</th>
                        <th className="p-3 font-mono">Hardware Device ID</th>
                        <th className="p-3 font-mono" title="Public IP address of the Wi-Fi router / gateway shared by all devices on this network">
                          Network IP (Wi-Fi Gateway)
                        </th>
                        <th className="p-3">Activity Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 font-mono">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-500">
                            {logSearch
                              ? "No access events matching your search filter."
                              : "No entry or exit access events recorded yet."}
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map((log: any) => (
                          <tr key={log.id} className="hover:bg-slate-800/30 transition">
                            <td className="p-3 text-slate-400 whitespace-nowrap text-[11px]">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="p-3 text-center">
                              {log.eventType === "ENTRY" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 text-[10px] font-bold">
                                  <LogIn className="w-3 h-3" /> ENTRY
                                </span>
                              ) : log.eventType === "EXIT" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/80 text-[10px] font-bold">
                                  <LogOut className="w-3 h-3" /> EXIT
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 text-[10px] font-bold">
                                  {log.eventType}
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-bold text-cyan-300">{log.rollNumber}</td>
                            <td className="p-3 text-slate-200 font-sans">{log.studentName}</td>
                            <td
                              className="p-3 text-[11px] text-slate-400 max-w-[150px] truncate"
                              title={log.deviceId}
                            >
                              {log.deviceId}
                            </td>
                            <td className="p-3 text-[11px] text-slate-300 font-mono">
                              <span className="font-semibold text-white">{log.ipAddress}</span>
                              <span className="block text-[9px] text-slate-500">Wi-Fi Router Gateway</span>
                            </td>
                            <td
                              className="p-3 text-[11px] text-slate-400 max-w-[240px] truncate"
                              title={log.details || log.userAgent}
                            >
                              {log.details || log.userAgent}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Zoomed Photo Modal */}
        {zoomedPhoto && (
          <div
            onClick={() => setZoomedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-slate-800 p-4 rounded-3xl max-w-md w-full text-center shadow-2xl space-y-3"
            >
              <h4 className="text-xs font-mono text-cyan-300 font-semibold px-2 break-words">
                {zoomedPhoto.title}
              </h4>
              <div className="w-full aspect-[4/3] bg-slate-950 rounded-2xl border border-slate-700 overflow-hidden flex items-center justify-center">
                <img
                  src={zoomedPhoto.url}
                  alt={zoomedPhoto.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <button
                onClick={() => setZoomedPhoto(null)}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 rounded-xl cursor-pointer transition"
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
