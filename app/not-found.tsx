import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-4">
        <h2 className="text-2xl font-bold text-white font-mono">404 - Not Found</h2>
        <p className="text-xs text-slate-400">The requested page or resource could not be found.</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-mono transition"
        >
          Return to Assignment Portal
        </Link>
      </div>
    </div>
  );
}
