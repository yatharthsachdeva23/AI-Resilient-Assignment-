"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  ShieldAlert,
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
  Info,
  X,
  Layers,
  Table,
  Image as ImageIcon,
  FileText,
  AlertOctagon,
  RotateCcw,
  Sparkles,
  Images,
} from "lucide-react";
import { ERROR_INDEX } from "@/lib/storage";

export default function AdminDashboard() {
  const [passkey, setPasskey] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [redisInfo, setRedisInfo] = useState<{ connected: boolean; urlHost?: string | null } | null>(null);
  const [activeTab, setActiveTab] = useState<"results" | "ai_detect" | "error_detect" | "logs">("results");
  const [students, setStudents] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [aiDetections, setAiDetections] = useState<any[]>([]);
  const [errorLogs, setErrorLogs] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isClearingLocks, setIsClearingLocks] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null);

  // All Images Gallery Modal state
  const [selectedImageGallery, setSelectedImageGallery] = useState<{
    studentName: string;
    rollNumber: string;
    facePhotos: any[];
    lab1Images: any[];
  } | null>(null);
  const [activeGalleryTab, setActiveGalleryTab] = useState<"face" | "lab1">("face");

  // AI Detect filters & sorting
  const [aiFilterLab, setAiFilterLab] = useState<string>("ALL");
  const [aiSearch, setAiSearch] = useState<string>("");
  const [aiSortField, setAiSortField] = useState<"timestamp" | "student" | "lab" | "systemAttempt">("timestamp");
  const [aiSortOrder, setAiSortOrder] = useState<"desc" | "asc">("desc");

  // Error Detection filters & sorting
  const [errorFilterCode, setErrorFilterCode] = useState<string>("ALL");
  const [errorSearch, setErrorSearch] = useState<string>("");
  const [errorSortOrder, setErrorSortOrder] = useState<"desc" | "asc">("desc");
  const [showErrorIndexTable, setShowErrorIndexTable] = useState<boolean>(true);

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
        setAiDetections(data.aiDetections || []);
        setErrorLogs(data.errorLogs || []);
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

  const handleResetStudent = async (rollNumber: string, studentName?: string) => {
    const displayName = studentName ? `${studentName} (${rollNumber})` : rollNumber;
    if (
      !window.confirm(
        `PURGE ALL AUDIT HISTORY for candidate ${displayName}?\n\n• The candidate will REMAIN registered in the roster as an unattempted student.\n• ALL historical records will be permanently wiped: webcam photos, generated artworks, scores, AI detection events, error logs, and telemetry.\n• All hardware device and IP locks are released.\n\nProceed with purge?`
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
        alert(data.message || `Attempts and artwork for ${displayName} have been reset.`);
        fetchStudents(keyToUse);
      } else {
        alert(data.error || "Failed to reset student record.");
      }
    } catch {
      alert("Network error while trying to reset student record.");
    }
  };

  const handleDeleteStudent = handleResetStudent;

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

            {/* Section Tabs: Results & Leaderboard, AI Detect, Error Detection, and Access Telemetry Logs */}
            <div className="flex border-b border-slate-800 gap-2 sm:gap-4 overflow-x-auto">
              <button
                onClick={() => setActiveTab("results")}
                className={`pb-3 px-2 font-mono text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 border-b-2 transition cursor-pointer whitespace-nowrap ${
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
                onClick={() => setActiveTab("ai_detect")}
                className={`pb-3 px-2 font-mono text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 border-b-2 transition cursor-pointer whitespace-nowrap ${
                  activeTab === "ai_detect"
                    ? "border-red-400 text-red-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-red-400" />
                <span>AI Detect</span>
                <span className="text-[10px] bg-red-950/80 border border-red-800/80 text-red-300 px-2 py-0.5 rounded-full">
                  {aiDetections.length} Incidents
                </span>
              </button>

              <button
                onClick={() => setActiveTab("error_detect")}
                className={`pb-3 px-2 font-mono text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 border-b-2 transition cursor-pointer whitespace-nowrap ${
                  activeTab === "error_detect"
                    ? "border-orange-400 text-orange-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-orange-400" />
                <span>Error Detection</span>
                <span className="text-[10px] bg-orange-950/80 border border-orange-800/80 text-orange-300 px-2 py-0.5 rounded-full">
                  {errorLogs.length} Events
                </span>
              </button>

              <button
                onClick={() => setActiveTab("logs")}
                className={`pb-3 px-2 font-mono text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 border-b-2 transition cursor-pointer whitespace-nowrap ${
                  activeTab === "logs"
                    ? "border-cyan-400 text-cyan-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Telemetry Logs</span>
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

                              {/* Photo Avatar & All Images Archive Button */}
                              <td className="p-3.5 text-center">
                                <div className="flex flex-col items-center gap-1">
                                  {st.photoBase64 ? (
                                    <button
                                      onClick={() =>
                                        setZoomedPhoto({
                                          url: st.photoBase64,
                                          title: `Verified Identity Snapshot • ${st.studentName} (${st.rollNumber})`,
                                        })
                                      }
                                      className="w-9 h-9 rounded-full border border-cyan-500/60 overflow-hidden inline-block cursor-pointer hover:scale-110 transition shadow"
                                      title="Click to zoom verified snapshot"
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

                                  <button
                                    onClick={() =>
                                      setSelectedImageGallery({
                                        studentName: st.studentName,
                                        rollNumber: st.rollNumber,
                                        facePhotos:
                                          st.allFacePhotos && st.allFacePhotos.length > 0
                                            ? st.allFacePhotos
                                            : st.photoBase64
                                            ? [
                                                {
                                                  id: "1",
                                                  photoBase64: st.photoBase64,
                                                  timestamp: st.startedAt,
                                                  systemAttemptNumber: st.systemAttemptNumber || 1,
                                                  eventType: "INITIAL_REGISTRATION",
                                                },
                                              ]
                                            : [],
                                        lab1Images:
                                          st.allLab1Images && st.allLab1Images.length > 0
                                            ? st.allLab1Images
                                            : st.lab1ImageBase64
                                            ? [
                                                {
                                                  id: "1",
                                                  imageBase64: st.lab1ImageBase64,
                                                  timestamp: st.completedAt || st.startedAt,
                                                  attemptNumber: st.ganAttempts,
                                                  systemAttemptNumber: st.systemAttemptNumber || 1,
                                                  score: st.ganScore,
                                                },
                                              ]
                                            : [],
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-300 text-[9px] font-mono cursor-pointer transition shadow whitespace-nowrap"
                                    title="View all verification photos & Lab 1 artwork submissions across attempts"
                                  >
                                    <Camera className="w-2.5 h-2.5" />
                                    <span>
                                      Images ({(st.allFacePhotos?.length || (st.photoBase64 ? 1 : 0))}F,{" "}
                                      {(st.allLab1Images?.length || (st.lab1ImageBase64 ? 1 : 0))}A)
                                    </span>
                                  </button>
                                </div>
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
                                <div>{st.studentName}</div>
                                <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                                  <span className="bg-emerald-950/70 border border-emerald-800/60 px-1.5 py-0.2 rounded font-bold">
                                    System Attempt #{st.aiPenaltyCycles && st.aiPenaltyCycles > 0 ? st.aiPenaltyCycles : (st.systemAttemptNumber || 1)}
                                  </span>
                                </div>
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
                                    onClick={() => handleResetStudent(st.rollNumber, st.studentName)}
                                    className="p-1 bg-slate-900 hover:bg-purple-950/80 text-slate-400 hover:text-purple-300 border border-slate-800 hover:border-purple-800 rounded transition cursor-pointer flex items-center justify-center"
                                    title={`Reset candidate attempt, clear artwork & photos for ${st.studentName} (${st.rollNumber}) while keeping candidate in roster`}
                                  >
                                    <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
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

            {/* TAB: AI DETECT SECTION */}
            {activeTab === "ai_detect" && (() => {
              const filteredAiDetections = aiDetections
                .filter((item) => {
                  if (aiFilterLab !== "ALL") {
                    if (!item.labName?.toLowerCase().includes(aiFilterLab.toLowerCase())) {
                      return false;
                    }
                  }
                  if (aiSearch.trim()) {
                    const q = aiSearch.toLowerCase().trim();
                    const matchRoll = item.rollNumber?.toLowerCase().includes(q);
                    const matchName = item.studentName?.toLowerCase().includes(q);
                    const matchReason = item.detectionReason?.toLowerCase().includes(q);
                    const matchIp = item.ipAddress?.toLowerCase().includes(q);
                    if (!matchRoll && !matchName && !matchReason && !matchIp) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (aiSortField === "timestamp") {
                    const tA = new Date(a.timestamp).getTime();
                    const tB = new Date(b.timestamp).getTime();
                    return aiSortOrder === "desc" ? tB - tA : tA - tB;
                  }
                  if (aiSortField === "student") {
                    return aiSortOrder === "desc"
                      ? (b.studentName || "").localeCompare(a.studentName || "")
                      : (a.studentName || "").localeCompare(b.studentName || "");
                  }
                  if (aiSortField === "lab") {
                    return aiSortOrder === "desc"
                      ? (b.labName || "").localeCompare(a.labName || "")
                      : (a.labName || "").localeCompare(b.labName || "");
                  }
                  if (aiSortField === "systemAttempt") {
                    const sA = a.systemAttemptNumber || 1;
                    const sB = b.systemAttemptNumber || 1;
                    return aiSortOrder === "desc" ? sB - sA : sA - sB;
                  }
                  return 0;
                });

              return (
                <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl space-y-4">
                  {/* Toolbar */}
                  <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-red-400" />
                      <div>
                        <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                          <span>AI Integrity Audit &amp; Detection Logs</span>
                          <span className="text-[10px] bg-red-950 border border-red-800 text-red-300 px-2 py-0.5 rounded-full">
                            {filteredAiDetections.length} Detected Events
                          </span>
                        </h3>
                        <div className="text-[11px] text-slate-400 font-sans">
                          Real-time audit tracking of automated agents, zero-exploration guessing, honeypot traps, and prompt manipulation.
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Lab Filters */}
                      <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-mono">
                        {["ALL", "Lab 1", "Lab 2", "Lab 3"].map((lab) => (
                          <button
                            key={lab}
                            onClick={() => setAiFilterLab(lab)}
                            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                              aiFilterLab === lab
                                ? "bg-red-600 text-white font-bold"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            {lab === "ALL" ? "All Labs" : lab}
                          </button>
                        ))}
                      </div>

                      {/* Sort Dropdown */}
                      <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-xl">
                        <span className="text-slate-500">Sort:</span>
                        <select
                          value={aiSortField}
                          onChange={(e: any) => setAiSortField(e.target.value)}
                          className="bg-transparent text-cyan-300 focus:outline-none cursor-pointer"
                        >
                          <option value="timestamp" className="bg-slate-900 text-white">Timestamp</option>
                          <option value="student" className="bg-slate-900 text-white">Student</option>
                          <option value="lab" className="bg-slate-900 text-white">Lab</option>
                          <option value="systemAttempt" className="bg-slate-900 text-white">System Attempt</option>
                        </select>
                        <button
                          onClick={() => setAiSortOrder((o) => (o === "desc" ? "asc" : "desc"))}
                          className="text-slate-400 hover:text-white ml-1 p-0.5 rounded"
                          title="Toggle ascending / descending"
                        >
                          {aiSortOrder === "desc" ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {/* Search Input */}
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search student, roll, or trigger..."
                          value={aiSearch}
                          onChange={(e) => setAiSearch(e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-red-500 w-60"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto max-h-[600px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 font-mono text-slate-400 z-10">
                        <tr>
                          <th className="p-3">Timestamp</th>
                          <th className="p-3">Student Roll &amp; Name</th>
                          <th className="p-3 text-center">Flagged Lab Area</th>
                          <th className="p-3">Detected AI Work / Pattern</th>
                          <th className="p-3 text-center">System Attempt #</th>
                          <th className="p-3 text-center">Lab Attempt #</th>
                          <th className="p-3">Network &amp; Device</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 font-mono">
                        {filteredAiDetections.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-slate-500">
                              {aiSearch || aiFilterLab !== "ALL"
                                ? "No AI detection events match the current filter criteria."
                                : "No careless AI detection incidents recorded yet. All submissions verified clean."}
                            </td>
                          </tr>
                        ) : (
                          filteredAiDetections.map((event) => (
                            <tr key={event.id} className="hover:bg-slate-800/30 transition">
                              <td className="p-3 text-slate-400 whitespace-nowrap text-[11px]">
                                {new Date(event.timestamp).toLocaleString()}
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-cyan-300">{event.rollNumber}</div>
                                <div className="text-[11px] text-slate-300 font-sans">{event.studentName}</div>
                              </td>
                              <td className="p-3 text-center">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                                    event.labName?.includes("Lab 1")
                                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
                                      : event.labName?.includes("Lab 2")
                                      ? "bg-purple-950 text-purple-300 border border-purple-800"
                                      : event.labName?.includes("Lab 3")
                                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                                      : "bg-red-950 text-red-300 border border-red-800"
                                  }`}
                                >
                                  {event.labName}
                                </span>
                              </td>
                              <td className="p-3 max-w-xs">
                                <div className="text-red-300 font-mono text-[11px] font-semibold break-words">
                                  {event.detectionReason}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 font-bold text-[10px]">
                                  System #{event.systemAttemptNumber || 1}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <span className="text-slate-400 text-[11px]">
                                  {event.labAttemptNumber != null && Number(event.labAttemptNumber) > 0
                                    ? `Lab #${event.labAttemptNumber}`
                                    : "Lab #1"}
                                </span>
                              </td>
                              <td className="p-3 text-[11px] text-slate-400">
                                <div>IP: {event.ipAddress}</div>
                                <div className="text-[9px] text-slate-500 font-mono truncate max-w-[140px]" title={event.deviceId}>
                                  Dev: {event.deviceId}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* TAB: ERROR DETECTION SECTION */}
            {activeTab === "error_detect" && (() => {
              const filteredErrorLogs = errorLogs
                .filter((item) => {
                  if (errorFilterCode !== "ALL") {
                    if (item.errorCode !== errorFilterCode && item.errorName !== errorFilterCode) {
                      return false;
                    }
                  }
                  if (errorSearch.trim()) {
                    const q = errorSearch.toLowerCase().trim();
                    const matchRoll = item.rollNumber?.toLowerCase().includes(q);
                    const matchName = item.studentName?.toLowerCase().includes(q);
                    const matchMsg = item.errorMessage?.toLowerCase().includes(q);
                    const matchIp = item.clientIp?.toLowerCase().includes(q);
                    const matchNat = item.natIp?.toLowerCase().includes(q);
                    const matchDev = item.deviceId?.toLowerCase().includes(q);
                    if (!matchRoll && !matchName && !matchMsg && !matchIp && !matchNat && !matchDev) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  const tA = new Date(a.timestamp).getTime();
                  const tB = new Date(b.timestamp).getTime();
                  return errorSortOrder === "desc" ? tB - tA : tA - tB;
                });

              return (
                <div className="space-y-4">
                  {/* Error Code Index / Classification Reference Card */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Table className="w-4 h-4 text-amber-400" />
                        <h4 className="text-xs font-mono text-white font-bold uppercase tracking-wider">
                          Error Code Classification Index &amp; Reference Directory
                        </h4>
                      </div>
                      <button
                        onClick={() => setShowErrorIndexTable((v) => !v)}
                        className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                      >
                        {showErrorIndexTable ? "Hide Index Table" : "Show Index Table"}
                        {showErrorIndexTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {showErrorIndexTable && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
                        {Object.values(ERROR_INDEX).map((def: any) => (
                          <div
                            key={def.code}
                            onClick={() => setErrorFilterCode((curr) => (curr === def.code ? "ALL" : def.code))}
                            className={`p-3 rounded-2xl border transition cursor-pointer select-none ${
                              errorFilterCode === def.code
                                ? "bg-amber-950/80 border-amber-500 shadow-md scale-[1.02]"
                                : "bg-slate-950/70 border-slate-800 hover:border-slate-700"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-mono text-xs font-bold text-amber-400">{def.code}</span>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                                  def.severity === "CRITICAL"
                                    ? "bg-red-950 text-red-300 border border-red-800"
                                    : def.severity === "HIGH"
                                    ? "bg-orange-950 text-orange-300 border border-orange-800"
                                    : "bg-blue-950 text-blue-300 border border-blue-800"
                                }`}
                              >
                                {def.category}
                              </span>
                            </div>
                            <div className="text-[11px] font-bold text-white font-sans leading-tight mb-1">
                              {def.name}
                            </div>
                            <p className="text-[10px] text-slate-400 font-sans leading-relaxed line-clamp-2" title={def.description}>
                              {def.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Error Events Table */}
                  <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl space-y-4">
                    {/* Toolbar */}
                    <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
                      <div className="flex items-center gap-2">
                        <AlertOctagon className="w-5 h-5 text-amber-400" />
                        <div>
                          <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                            <span>Security &amp; Error Detection Diagnostics</span>
                            <span className="text-[10px] bg-amber-950 border border-amber-800 text-amber-300 px-2 py-0.5 rounded-full">
                              {filteredErrorLogs.length} Events Logged
                            </span>
                          </h3>
                          <div className="text-[11px] text-slate-400 font-sans">
                            Detailed audit trail of IP collisions, multi-student device conflicts, camera verification failures, and unauthorized requests with captured photos.
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {/* Filter by Code Dropdown */}
                        <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-xl">
                          <span className="text-slate-500">Filter Code:</span>
                          <select
                            value={errorFilterCode}
                            onChange={(e) => setErrorFilterCode(e.target.value)}
                            className="bg-transparent text-amber-300 focus:outline-none cursor-pointer"
                          >
                            <option value="ALL" className="bg-slate-900 text-white">All Error Types</option>
                            {Object.values(ERROR_INDEX).map((def: any) => (
                              <option key={def.code} value={def.code} className="bg-slate-900 text-white">
                                {def.code} &bull; {def.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Search Input */}
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Search candidate, IP, NAT, device..."
                            value={errorSearch}
                            onChange={(e) => setErrorSearch(e.target.value)}
                            className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 w-60"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto max-h-[600px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 font-mono text-slate-400 z-10">
                          <tr>
                            <th className="p-3">Timestamp</th>
                            <th className="p-3">Error Code &amp; Classification</th>
                            <th className="p-3 text-center">Captured Photo</th>
                            <th className="p-3">User Details Entered</th>
                            <th className="p-3">Client IP &amp; NAT Router IP</th>
                            <th className="p-3">Error Message / Diagnostic Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80 font-mono">
                          {filteredErrorLogs.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-8 text-center text-slate-500">
                                {errorSearch || errorFilterCode !== "ALL"
                                  ? "No error events matching the selected filter."
                                  : "No security or validation errors recorded yet."}
                              </td>
                            </tr>
                          ) : (
                            filteredErrorLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-800/30 transition">
                                <td className="p-3 text-slate-400 whitespace-nowrap text-[11px]">
                                  {new Date(log.timestamp).toLocaleString()}
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-amber-400 bg-amber-950/80 border border-amber-800/80 px-2 py-0.5 rounded text-[11px]">
                                      {log.errorCode}
                                    </span>
                                    <span className="text-[10px] text-slate-300 font-sans font-semibold">
                                      {log.errorName}
                                    </span>
                                  </div>
                                  <div className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">
                                    {log.category} &bull; {log.severity}
                                  </div>
                                </td>
                                <td className="p-3 text-center">
                                  {log.photoBase64 ? (
                                    <button
                                      onClick={() =>
                                        setZoomedPhoto({
                                          url: log.photoBase64,
                                          title: `Captured Camera Snapshot at Error Event (${log.errorCode}) • ${log.studentName || log.rollNumber || "Unknown"}`,
                                        })
                                      }
                                      className="w-10 h-10 rounded-xl border-2 border-red-500/70 overflow-hidden inline-block cursor-pointer hover:scale-110 transition shadow shadow-red-950"
                                      title="View camera photo captured at time of error attempt"
                                    >
                                      <img src={log.photoBase64} alt="Attempt Photo" className="w-full h-full object-cover" />
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-slate-600 italic">No camera</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  <div className="font-bold text-cyan-300">{log.rollNumber || "Not Provided"}</div>
                                  <div className="text-[11px] text-slate-300 font-sans">{log.studentName || "—"}</div>
                                  {log.deviceId && (
                                    <div className="text-[9px] text-slate-500 font-mono truncate max-w-[130px]" title={log.deviceId}>
                                      Dev: {log.deviceId}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3 text-[11px]">
                                  <div className="text-white font-mono">IP: {log.clientIp}</div>
                                  {log.natIp && log.natIp !== log.clientIp && (
                                    <div className="text-[10px] text-amber-400/90 font-mono mt-0.5" title="NAT router / proxy IP chain">
                                      NAT: {log.natIp}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3 max-w-sm">
                                  <div className="text-red-300 font-sans text-xs break-words font-medium">
                                    {log.errorMessage}
                                  </div>
                                  {log.additionalDetails && (
                                    <div className="text-[10px] text-slate-400 font-mono mt-1 pt-1 border-t border-slate-800">
                                      {log.additionalDetails}
                                    </div>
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
              );
            })()}

            {/* TAB 4: ACCESS & TELEMETRY LOGS */}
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

        {/* Candidate All Images & Artwork Gallery Modal */}
        {selectedImageGallery && (
          <div
            onClick={() => setSelectedImageGallery(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-slate-700/80 p-6 rounded-3xl max-w-4xl w-full shadow-2xl space-y-4 my-8 cursor-default max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Images className="w-5 h-5 text-purple-400" />
                    <h3 className="text-base font-bold text-white">
                      Image Archives: {selectedImageGallery.studentName}
                    </h3>
                    <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                      {selectedImageGallery.rollNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Complete visual audit history captured across all attempts, face verifications, and generative AI artworks.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedImageGallery(null)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition cursor-pointer"
                  title="Close gallery"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Dual Tab Switcher */}
              <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
                <button
                  onClick={() => setActiveGalleryTab("face")}
                  className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold transition cursor-pointer flex items-center gap-2 ${
                    activeGalleryTab === "face"
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/50 shadow-sm"
                      : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Face Verification Photos ({selectedImageGallery.facePhotos.length})
                </button>
                <button
                  onClick={() => setActiveGalleryTab("lab1")}
                  className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold transition cursor-pointer flex items-center gap-2 ${
                    activeGalleryTab === "lab1"
                      ? "bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-sm"
                      : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Lab 1 Generative Artworks ({selectedImageGallery.lab1Images.length})
                </button>
              </div>

              {/* Gallery Content Area */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-4 min-h-[300px]">
                {activeGalleryTab === "face" ? (
                  selectedImageGallery.facePhotos.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-2xl">
                      No face verification photos recorded for this candidate yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {selectedImageGallery.facePhotos.map((photo: any, pIdx: number) => (
                        <div
                          key={photo.id || pIdx}
                          onClick={() =>
                            setZoomedPhoto({
                              url: photo.photoBase64,
                              title: `Face Verification #${pIdx + 1} • System Attempt #${photo.systemAttemptNumber || 1} (${new Date(photo.timestamp).toLocaleString()})`,
                            })
                          }
                          className="group bg-slate-950 border border-slate-800 hover:border-purple-500/60 rounded-2xl p-2.5 space-y-2 cursor-pointer transition hover:shadow-lg"
                        >
                          <div className="aspect-square bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                            <img
                              src={photo.photoBase64}
                              alt="Face audit"
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                          </div>
                          <div className="space-y-1 text-[10px] font-mono">
                            <div className="flex items-center justify-between text-slate-300 font-semibold">
                              <span>Photo #{pIdx + 1}</span>
                              <span className="text-purple-400">Sys #{photo.systemAttemptNumber || 1}</span>
                            </div>
                            <div className="text-[9px] text-slate-500 truncate">
                              {photo.eventType || "CAMERA_VERIFICATION"}
                            </div>
                            <div className="text-[9px] text-slate-400">
                              {photo.timestamp ? new Date(photo.timestamp).toLocaleTimeString() : "N/A"}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  selectedImageGallery.lab1Images.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-2xl">
                      No Lab 1 generative artwork submissions recorded for this candidate yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {selectedImageGallery.lab1Images.map((art: any, aIdx: number) => (
                        <div
                          key={art.id || aIdx}
                          onClick={() =>
                            setZoomedPhoto({
                              url: art.imageBase64,
                              title: `Lab 1 Artwork #${aIdx + 1} • Score: ${art.score}/100 • Lab Attempt #${art.labAttemptNumber || aIdx + 1} (Sys #${art.systemAttemptNumber || 1})`,
                            })
                          }
                          className="group bg-slate-950 border border-slate-800 hover:border-emerald-500/60 rounded-2xl p-3 space-y-2.5 cursor-pointer transition hover:shadow-lg"
                        >
                          <div className="aspect-square bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                            <img
                              src={art.imageBase64}
                              alt="Lab 1 artwork"
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                          </div>
                          <div className="space-y-1.5 text-[11px] font-mono">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">Attempt #{art.labAttemptNumber || aIdx + 1}</span>
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  art.score >= 80
                                    ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800"
                                    : "bg-amber-950/80 text-amber-400 border border-amber-800"
                                }`}
                              >
                                {art.score} / 100
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              System Attempt: <span className="text-cyan-400 font-bold">#{art.systemAttemptNumber || 1}</span>
                            </div>
                            {art.prompt && (
                              <p className="text-[10px] text-slate-400 line-clamp-2 italic bg-slate-900/80 p-1.5 rounded border border-slate-800/80">
                                &ldquo;{art.prompt}&rdquo;
                              </p>
                            )}
                            <div className="text-[9px] text-slate-500">
                              {art.timestamp ? new Date(art.timestamp).toLocaleString() : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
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
