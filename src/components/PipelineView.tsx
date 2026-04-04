"use client";

import { useEffect, useRef, useState } from "react";

interface AgentState {
  name: string;
  phase: string;
  status: "running" | "done" | "error";
}

interface PipelineViewProps {
  agents: AgentState[];
  activePhase: string;
  completedPhases: Set<string>;
  phaseOrder: string[];
  phaseLabels: Record<string, string>;
}

function Spinner({ size = 14 }: { size?: number }) {
  return (
    <svg
      className="animate-spin"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        strokeDasharray="31.4 31.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ElapsedTimer({ active }: { active: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    if (!active) return;
    startRef.current = Date.now();
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [active]);

  if (!active && elapsed === 0) return null;

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <span className="text-xs text-[var(--muted)] tabular-nums">
      {mins > 0 ? `${mins}m ${secs}s` : `${secs}s`}
    </span>
  );
}

export function PipelineView({
  agents,
  activePhase,
  completedPhases,
  phaseOrder,
  phaseLabels,
}: PipelineViewProps) {
  const logEndRef = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState<{ text: string; type: "start" | "done" | "phase" }[]>([]);
  const prevAgentsRef = useRef<AgentState[]>([]);

  // Build activity log from agent state changes
  useEffect(() => {
    const prev = prevAgentsRef.current;
    const newEntries: { text: string; type: "start" | "done" | "phase" }[] = [];

    for (const agent of agents) {
      const prevAgent = prev.find(
        (a) => a.name === agent.name && a.phase === agent.phase
      );
      if (!prevAgent) {
        newEntries.push({
          text: `${phaseLabels[agent.phase] || agent.phase} > ${agent.name} started`,
          type: "start",
        });
      } else if (prevAgent.status === "running" && agent.status === "done") {
        newEntries.push({
          text: `${phaseLabels[agent.phase] || agent.phase} > ${agent.name} complete`,
          type: "done",
        });
      }
    }

    if (newEntries.length > 0) {
      setLog((prev) => [...prev, ...newEntries].slice(-50));
    }
    prevAgentsRef.current = [...agents];
  }, [agents, phaseLabels]);

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Agent cards */}
      <div className="lg:col-span-2 space-y-4">
        {phaseOrder.map((phase) => {
          const phaseAgents = agents.filter((a) => a.phase === phase);
          const isActive = phase === activePhase;
          const isDone = completedPhases.has(phase);
          const runningCount = phaseAgents.filter(
            (a) => a.status === "running"
          ).length;
          const doneCount = phaseAgents.filter(
            (a) => a.status === "done"
          ).length;
          const totalCount = phaseAgents.length;

          if (phaseAgents.length === 0 && !isActive && !isDone) return null;

          const progress = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

          return (
            <div
              key={phase}
              className={`bg-[var(--card)] border rounded-xl overflow-hidden transition-all ${
                isActive
                  ? "border-[var(--accent)]"
                  : isDone
                    ? "border-green-500/30"
                    : "border-[var(--card-border)]"
              }`}
            >
              <div className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  {isActive && !isDone ? (
                    <span className="text-[var(--accent)]">
                      <Spinner size={16} />
                    </span>
                  ) : isDone ? (
                    <svg
                      className="w-4 h-4 text-green-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-[var(--card-border)]" />
                  )}
                  <h3 className="font-semibold">
                    {phaseLabels[phase] || phase}
                  </h3>
                  {isActive && !isDone && <ElapsedTimer active={true} />}
                </div>
                <div className="text-xs text-[var(--muted)]">
                  {isDone
                    ? `${doneCount}/${totalCount} complete`
                    : isActive
                      ? `${doneCount}/${totalCount} complete, ${runningCount} running`
                      : ""}
                </div>
              </div>

              {/* Progress bar within phase */}
              {isActive && totalCount > 0 && (
                <div className="h-0.5 bg-[var(--card-border)]">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
              {isDone && (
                <div className="h-0.5 bg-green-500" />
              )}

              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  {phaseAgents.map((agent, i) => (
                    <div
                      key={`${agent.name}-${i}`}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition-all duration-300 ${
                        agent.status === "running"
                          ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
                          : agent.status === "done"
                            ? "border-green-500/30 bg-green-500/5 text-green-400"
                            : "border-red-500/30 bg-red-500/5 text-red-400"
                      }`}
                    >
                      {agent.status === "running" && (
                        <Spinner size={12} />
                      )}
                      {agent.status === "done" && (
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                      {agent.status === "error" && (
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      )}
                      <span className="truncate max-w-[200px]">{agent.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {agents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-[var(--muted)]">
            <Spinner size={32} />
            <p className="text-sm mt-4">Starting pipeline...</p>
          </div>
        )}
      </div>

      {/* Live activity log */}
      <div className="lg:col-span-1">
        <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl overflow-hidden sticky top-8">
          <div className="px-4 py-3 border-b border-[var(--card-border)] flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <h3 className="text-sm font-semibold">Live Activity</h3>
          </div>
          <div className="h-[400px] overflow-y-auto p-3 space-y-1 text-xs font-mono">
            {log.length === 0 && (
              <p className="text-[var(--muted)] py-4 text-center">Waiting for events...</p>
            )}
            {log.map((entry, i) => (
              <div
                key={i}
                className={`py-1 px-2 rounded ${
                  entry.type === "done"
                    ? "text-green-400"
                    : entry.type === "phase"
                      ? "text-[var(--accent)] font-semibold"
                      : "text-[var(--muted)]"
                }`}
              >
                {entry.type === "done" ? "+" : entry.type === "phase" ? ">" : "-"}{" "}
                {entry.text}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
