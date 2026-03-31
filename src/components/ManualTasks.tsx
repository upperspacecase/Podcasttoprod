"use client";

import { useState } from "react";

interface ManualTask {
  task: string;
  reason: string;
  priority?: string;
  time_estimate?: string;
  instructions?: string;
}

export function ManualTasks({
  tasks,
  done,
}: {
  tasks: ManualTask[];
  done: boolean;
}) {
  const [checked, setChecked] = useState<Set<number>>(new Set());

  function toggle(index: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  if (!done) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--muted)]">
        <p className="text-sm">
          Manual tasks will be compiled after the review phase...
        </p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-8 text-center">
        <p className="text-green-400 font-medium">
          No manual tasks required — the product is fully self-contained.
        </p>
      </div>
    );
  }

  const priorityOrder: Record<string, number> = {
    critical: 0,
    important: 1,
    "nice-to-have": 2,
  };
  const sorted = [...tasks].sort(
    (a, b) =>
      (priorityOrder[a.priority || "important"] ?? 1) -
      (priorityOrder[b.priority || "important"] ?? 1)
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm text-[var(--muted)]">
          These tasks require manual action to get the product running:
        </p>
        <span className="text-xs text-[var(--muted)]">
          {checked.size}/{tasks.length} complete
        </span>
      </div>

      {sorted.map((task, i) => {
        const isChecked = checked.has(i);
        const priorityColor =
          task.priority === "critical"
            ? "text-red-400 bg-red-500/10 border-red-500/30"
            : task.priority === "important"
              ? "text-yellow-400 bg-yellow-500/10 border-yellow-500/30"
              : "text-blue-400 bg-blue-500/10 border-blue-500/30";

        return (
          <div
            key={i}
            className={`bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-5 transition-opacity ${
              isChecked ? "opacity-50" : ""
            }`}
          >
            <div className="flex items-start gap-4">
              <button
                onClick={() => toggle(i)}
                className={`mt-0.5 w-5 h-5 rounded border-2 shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                  isChecked
                    ? "bg-green-500 border-green-500"
                    : "border-[var(--card-border)] hover:border-[var(--accent)]"
                }`}
              >
                {isChecked && (
                  <svg
                    className="w-3 h-3 text-white"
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
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`font-medium ${isChecked ? "line-through" : ""}`}
                  >
                    {task.task}
                  </span>
                  {task.priority && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${priorityColor}`}
                    >
                      {task.priority}
                    </span>
                  )}
                  {task.time_estimate && (
                    <span className="text-[10px] text-[var(--muted)]">
                      ~{task.time_estimate}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--muted)]">{task.reason}</p>
                {task.instructions && (
                  <pre className="mt-2 text-xs bg-[var(--bg)] rounded-lg p-3 text-[var(--muted)] whitespace-pre-wrap">
                    {task.instructions}
                  </pre>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
