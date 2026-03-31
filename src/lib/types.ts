export interface AgentResult {
  agentId: string;
  agentName: string;
  phase: string;
  status: "running" | "done" | "error";
  output?: string;
}

export interface ProjectFile {
  path: string;
  content: string;
}

export interface ClickAnalysis {
  clarify: {
    problem_statement: string;
    target_users: string[];
    pain_points: string[];
    constraints: string[];
    success_criteria: string[];
  };
  landscape: {
    existing_solutions: { name: string; pros: string; cons: string }[];
    market_gaps: string[];
    technology_options: string[];
    key_differentiators: string[];
  };
  ideation: {
    approaches: {
      name: string;
      description: string;
      tech_stack: string[];
      complexity: "low" | "medium" | "high";
      impact: "low" | "medium" | "high";
      risks: string[];
    }[];
  };
  chosen: {
    approach_name: string;
    justification: string;
    tech_stack: string[];
    estimated_files: number;
  };
  kickoff: {
    product_name: string;
    architecture: string;
    file_plan: { path: string; purpose: string }[];
    data_models: string;
    manual_tasks: { task: string; reason: string }[];
  };
}

export interface PipelineEvent {
  type: "agent_start" | "agent_done" | "agent_error" | "phase_start" | "phase_done" | "file" | "manual_tasks" | "complete";
  phase?: string;
  agentId?: string;
  agentName?: string;
  data?: unknown;
}

export interface GeneratedProduct {
  analysis: ClickAnalysis;
  files: ProjectFile[];
  manualTasks: { task: string; reason: string }[];
}
