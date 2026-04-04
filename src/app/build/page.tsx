"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { PipelineView } from "@/components/PipelineView";
import { FileExplorer } from "@/components/FileExplorer";
import { ManualTasks } from "@/components/ManualTasks";

interface ProjectFile {
  path: string;
  content: string;
}

interface ManualTask {
  task: string;
  reason: string;
  priority?: string;
  time_estimate?: string;
  instructions?: string;
}

interface AgentState {
  name: string;
  phase: string;
  status: "running" | "done" | "error";
}

const PHASE_ORDER = [
  "clarify",
  "landscape",
  "ideate",
  "choose",
  "kickoff",
  "build",
  "reconcile",
  "review",
];

const PHASE_LABELS: Record<string, string> = {
  clarify: "Clarify",
  landscape: "Landscape",
  ideate: "Ideate",
  choose: "Choose",
  kickoff: "Kickoff",
  build: "Build",
  reconcile: "Reconcile",
  review: "Review",
};

export default function BuildPage() {
  const [agents, setAgents] = useState<AgentState[]>([]);
  const [activePhase, setActivePhase] = useState<string>("");
  const [completedPhases, setCompletedPhases] = useState<Set<string>>(
    new Set()
  );
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [manualTasks, setManualTasks] = useState<ManualTask[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [agentCount, setAgentCount] = useState(0);
  const [tab, setTab] = useState<"pipeline" | "files" | "tasks">("pipeline");
  const router = useRouter();
  const startedRef = useRef(false);

  const startPipeline = useCallback(async () => {
    const transcript = sessionStorage.getItem("transcript");
    if (!transcript) {
      router.push("/");
      return;
    }

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to start pipeline");
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            handleEvent(event);
          } catch {
            // skip malformed events
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
    }
  }, [router]);

  function handleEvent(event: {
    type: string;
    phase?: string;
    agentName?: string;
    data?: unknown;
  }) {
    switch (event.type) {
      case "phase_start":
        setActivePhase(event.phase || "");
        break;

      case "phase_done":
        setCompletedPhases((prev) => new Set([...prev, event.phase || ""]));
        break;

      case "agent_start":
        setAgents((prev) => [
          ...prev,
          {
            name: event.agentName || "",
            phase: event.phase || "",
            status: "running",
          },
        ]);
        setAgentCount((c) => c + 1);
        break;

      case "agent_done":
        setAgents((prev) =>
          prev.map((a) =>
            a.name === event.agentName && a.phase === event.phase
              ? { ...a, status: "done" }
              : a
          )
        );
        break;

      case "agent_error":
        if (event.agentName === "Pipeline") {
          // Fatal pipeline-level error — mark ALL running agents as errored and show the error
          setAgents((prev) =>
            prev.map((a) =>
              a.status === "running" ? { ...a, status: "error" } : a
            )
          );
          const errData = event.data as { error?: string } | undefined;
          setError(errData?.error || "Pipeline failed");
        } else {
          setAgents((prev) =>
            prev.map((a) =>
              a.name === event.agentName && a.phase === event.phase
                ? { ...a, status: "error" }
                : a
            )
          );
        }
        break;

      case "file":
        if (event.data && typeof event.data === "object" && "path" in event.data) {
          const newFile = event.data as ProjectFile;
          setFiles((prev) => {
            // If reconcile phase re-emits a file, replace the old version
            const existing = prev.findIndex((f) => f.path === newFile.path);
            if (existing >= 0) {
              const updated = [...prev];
              updated[existing] = newFile;
              return updated;
            }
            return [...prev, newFile];
          });
        }
        break;

      case "manual_tasks":
        if (Array.isArray(event.data)) {
          setManualTasks(event.data as ManualTask[]);
        }
        break;

      case "complete":
        setDone(true);
        if (event.data && typeof event.data === "object" && "agentCount" in event.data) {
          setAgentCount((event.data as { agentCount: number }).agentCount);
        }
        break;
    }
  }

  useEffect(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      startPipeline();
    }
  }, [startPipeline]);

  function handleDownloadZip() {
    // Build a simple zip-like download — each file as individual download
    // For a real zip, we'd use JSZip, but let's create a combined text file
    const combined = files
      .map((f) => `${"=".repeat(60)}\n// FILE: ${f.path}\n${"=".repeat(60)}\n${f.content}`)
      .join("\n\n");
    const blob = new Blob([combined], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "project-files.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {done ? "Product Built" : "Building Your Product..."}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {agentCount} agents deployed
            {activePhase && !done && ` — ${PHASE_LABELS[activePhase] || activePhase} phase`}
            {done && ` — ${files.length} files generated`}
          </p>
        </div>
        <div className="flex gap-2">
          {done && (
            <button
              onClick={handleDownloadZip}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm cursor-pointer transition-colors"
            >
              Download All Files
            </button>
          )}
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 rounded-lg border border-[var(--card-border)] text-sm hover:bg-[var(--card)] cursor-pointer transition-colors"
          >
            New Transcript
          </button>
        </div>
      </div>

      {/* Phase Progress Bar */}
      <div className="flex gap-1 mb-6">
        {PHASE_ORDER.map((phase) => {
          const isActive = phase === activePhase;
          const isDone = completedPhases.has(phase);
          return (
            <div key={phase} className="flex-1 flex flex-col items-center gap-1">
              <div
                className={`h-2 w-full rounded-full transition-all duration-500 ${
                  isDone
                    ? "bg-green-500"
                    : isActive
                      ? "bg-[var(--accent)] animate-pulse"
                      : "bg-[var(--card-border)]"
                }`}
              />
              <span
                className={`text-[10px] ${
                  isActive
                    ? "text-[var(--accent)] font-medium"
                    : isDone
                      ? "text-green-500"
                      : "text-[var(--muted)]"
                }`}
              >
                {PHASE_LABELS[phase]}
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm mb-6">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-[var(--card)] rounded-lg p-1 mb-6 w-fit">
        {(
          [
            { key: "pipeline", label: "Pipeline", count: agentCount },
            { key: "files", label: "Files", count: files.length },
            { key: "tasks", label: "Manual Tasks", count: manualTasks.length },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-md text-sm transition-colors cursor-pointer ${
              tab === t.key
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className="ml-1.5 text-xs opacity-70">({t.count})</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "pipeline" && (
        <PipelineView
          agents={agents}
          activePhase={activePhase}
          completedPhases={completedPhases}
          phaseOrder={PHASE_ORDER}
          phaseLabels={PHASE_LABELS}
        />
      )}
      {tab === "files" && <FileExplorer files={files} />}
      {tab === "tasks" && <ManualTasks tasks={manualTasks} done={done} />}
    </div>
  );
}
