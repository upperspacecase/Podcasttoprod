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

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcript.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Generation failed");
      }

      const data = await res.json();
      sessionStorage.setItem("generated", JSON.stringify(data));
      router.push("/results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4">
          Paste a transcript.{" "}
          <span className="gradient-text">Get a product.</span>
        </h1>
        <p className="text-[var(--muted)] text-lg max-w-2xl mx-auto">
          Drop in any podcast or meeting transcript. AI identifies the core
          problem being discussed and builds a working digital tool that solves
          it — instantly.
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
          {loading ? (
            <span className="flex items-center justify-center gap-3">
              <svg
                className="animate-spin h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Analyzing transcript and building your product...
            </span>
          ) : (
            "Build Product"
          )}
        </button>
      </form>

      <div className="mt-16 text-center">
        <p className="text-xs text-[var(--muted)] uppercase tracking-widest mb-6">
          How it works
        </p>
        <div className="grid grid-cols-3 gap-6">
          {[
            {
              step: "1",
              title: "Paste",
              desc: "Drop in any transcript",
            },
            {
              step: "2",
              title: "Analyze",
              desc: "AI finds the core problem",
            },
            {
              step: "3",
              title: "Build",
              desc: "Get a working tool instantly",
            },
          ].map((item) => (
            <div key={item.step} className="space-y-2">
              <div className="w-8 h-8 rounded-full bg-[var(--accent)] text-white text-sm font-bold flex items-center justify-center mx-auto">
                {item.step}
              </div>
              <div className="font-semibold">{item.title}</div>
              <div className="text-sm text-[var(--muted)]">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
