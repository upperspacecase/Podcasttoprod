"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!transcript.trim()) return;

    setLoading(true);
    setError("");

    // Store transcript and navigate to pipeline page
    sessionStorage.setItem("transcript", transcript.trim());
    router.push("/build");
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4">
          Paste a transcript.{" "}
          <span className="gradient-text">Get a product.</span>
        </h1>
        <p className="text-[var(--muted)] text-lg max-w-2xl mx-auto">
          Drop in any podcast or meeting transcript. 100 AI agents analyze the
          problem using the CLICK framework, scope approaches, pick the best
          one, and build a fully-fledged product — complete with everything you
          need to ship it.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste your podcast or meeting transcript here..."
            rows={14}
            className="w-full rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5 text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-y text-sm leading-relaxed"
          />
          <p className="text-xs text-[var(--muted)] mt-2">
            {transcript.length > 0
              ? `${transcript.split(/\s+/).filter(Boolean).length} words`
              : "Supports any format — raw text, timestamped, speaker-labeled"}
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !transcript.trim()}
          className="w-full py-4 rounded-xl font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-lg cursor-pointer"
        >
          {loading ? "Preparing..." : "Build Product"}
        </button>
      </form>

      {/* CLICK Framework explanation */}
      <div className="mt-16">
        <p className="text-xs text-[var(--muted)] uppercase tracking-widest mb-6 text-center">
          The CLICK Framework — 8 phases, ~100 agents
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              letter: "C",
              name: "Clarify",
              desc: "8 agents decompose the problem",
              color: "#7c3aed",
            },
            {
              letter: "L",
              name: "Landscape",
              desc: "10 agents map the market",
              color: "#8b5cf6",
            },
            {
              letter: "I",
              name: "Ideate",
              desc: "10 architects propose solutions",
              color: "#a78bfa",
            },
            {
              letter: "C",
              name: "Choose",
              desc: "5 judges pick the best",
              color: "#c4b5fd",
            },
            {
              letter: "K",
              name: "Kickoff",
              desc: "8 agents plan + binding contract",
              color: "#ec4899",
            },
            {
              letter: "B",
              name: "Build",
              desc: "50+ agents write every file",
              color: "#f43f5e",
            },
            {
              letter: "R",
              name: "Reconcile",
              desc: "Fix cross-file references",
              color: "#f59e0b",
            },
            {
              letter: "R",
              name: "Review",
              desc: "8 agents audit & document",
              color: "#10b981",
            },
          ].map((phase) => (
            <div
              key={phase.name}
              className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4"
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white mb-2"
                style={{ backgroundColor: phase.color }}
              >
                {phase.letter}
              </div>
              <div className="font-semibold text-sm">{phase.name}</div>
              <div className="text-xs text-[var(--muted)] mt-1">
                {phase.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
