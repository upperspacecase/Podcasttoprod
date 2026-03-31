"use client";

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

export function PipelineView({
  agents,
  activePhase,
  completedPhases,
  phaseOrder,
  phaseLabels,
}: PipelineViewProps) {
  return (
    <div className="space-y-4">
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

        if (phaseAgents.length === 0 && !isActive && !isDone) return null;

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
            <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--card-border)]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    isActive
                      ? "bg-[var(--accent)] animate-pulse"
                      : isDone
                        ? "bg-green-500"
                        : "bg-[var(--card-border)]"
                  }`}
                />
                <h3 className="font-semibold">
                  {phaseLabels[phase] || phase}
                </h3>
              </div>
              <div className="text-xs text-[var(--muted)]">
                {isDone
                  ? `${doneCount} agents complete`
                  : isActive
                    ? `${runningCount} running, ${doneCount} done`
                    : ""}
              </div>
            </div>
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {phaseAgents.map((agent, i) => (
                  <div
                    key={`${agent.name}-${i}`}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition-all ${
                      agent.status === "running"
                        ? "border-[var(--accent)]/40 bg-[var(--accent)]/5 text-[var(--accent)]"
                        : agent.status === "done"
                          ? "border-green-500/30 bg-green-500/5 text-green-400"
                          : "border-red-500/30 bg-red-500/5 text-red-400"
                    }`}
                  >
                    {agent.status === "running" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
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
          <div className="animate-spin h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full mb-4" />
          <p className="text-sm">Starting pipeline...</p>
        </div>
      )}
    </div>
  );
}
