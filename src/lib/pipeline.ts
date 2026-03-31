import { runJsonAgent, runAgent, runPool, resetAgentCounter } from "./agents";
import type { ClickAnalysis, PipelineEvent, ProjectFile } from "./types";

type Emit = (event: PipelineEvent) => void;

// ─── PHASE 1: CLARIFY ───────────────────────────────────────────────
async function runClarify(transcript: string, emit: Emit) {
  emit({ type: "phase_start", phase: "clarify" });

  const agents = [
    {
      name: "Problem Decomposer",
      prompt: `Analyze this transcript and identify the SINGLE core problem being discussed. Be specific — not vague. Return JSON: {"problem_statement": "...", "sub_problems": ["..."]}`,
    },
    {
      name: "User Persona Analyst",
      prompt: `From this transcript, identify who experiences the problem being discussed. Return JSON: {"target_users": ["user type 1", "user type 2"], "user_needs": ["need 1", "need 2"]}`,
    },
    {
      name: "Pain Point Extractor",
      prompt: `Extract every pain point, frustration, and complaint mentioned or implied in this transcript. Return JSON: {"pain_points": ["...", "..."], "severity_ranking": ["most severe first"]}`,
    },
    {
      name: "Constraint Identifier",
      prompt: `Identify any constraints, limitations, budgets, timelines, or technical requirements mentioned in this transcript. Return JSON: {"constraints": ["...", "..."], "non_negotiables": ["..."]}`,
    },
    {
      name: "Success Criteria Definer",
      prompt: `Based on this transcript, what would a successful solution look like? What outcomes are people hoping for? Return JSON: {"success_criteria": ["...", "..."], "metrics": ["..."]}`,
    },
    {
      name: "Emotion & Urgency Mapper",
      prompt: `Map the emotional tone and urgency around the problem in this transcript. What makes this problem urgent? Return JSON: {"urgency_level": "low|medium|high|critical", "emotional_drivers": ["..."], "triggers": ["..."]}`,
    },
    {
      name: "Stakeholder Mapper",
      prompt: `Identify all stakeholders affected by this problem based on the transcript. Return JSON: {"stakeholders": [{"role": "...", "impact": "...", "needs": "..."}]}`,
    },
    {
      name: "Root Cause Analyst",
      prompt: `Perform root cause analysis on the problem discussed. Why does this problem exist? Return JSON: {"root_causes": ["..."], "contributing_factors": ["..."], "systemic_issues": ["..."]}`,
    },
  ];

  const results = await runPool(
    agents.map((a) => async () => {
      emit({ type: "agent_start", phase: "clarify", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        "You are a product analyst. Analyze the transcript and return ONLY valid JSON. No explanation.",
        `${a.prompt}\n\nTRANSCRIPT:\n${transcript}`
      );
      emit({ type: "agent_done", phase: "clarify", agentName: a.name, data: result });
      return result;
    }),
    8
  );

  emit({ type: "phase_done", phase: "clarify" });
  return results;
}

// ─── PHASE 2: LANDSCAPE ─────────────────────────────────────────────
async function runLandscape(transcript: string, clarifyResults: Record<string, unknown>[], emit: Emit) {
  emit({ type: "phase_start", phase: "landscape" });
  const context = JSON.stringify(clarifyResults);

  const agents = [
    {
      name: "Existing Solutions Scanner",
      prompt: `Based on the problem analysis, what existing tools/products/solutions already address this problem? Return JSON: {"solutions": [{"name": "...", "pros": "...", "cons": "...", "pricing": "..."}]}`,
    },
    {
      name: "Market Gap Finder",
      prompt: `Based on the problem and existing solutions, where are the gaps? What's missing? Return JSON: {"gaps": ["..."], "underserved_segments": ["..."], "unmet_needs": ["..."]}`,
    },
    {
      name: "Technology Scanner",
      prompt: `What technologies, APIs, and frameworks would be most relevant for solving this problem? Return JSON: {"technologies": [{"name": "...", "why": "...", "maturity": "..."}], "apis": [{"name": "...", "purpose": "..."}]}`,
    },
    {
      name: "Differentiator Analyst",
      prompt: `What could make a new solution stand out from existing ones? Return JSON: {"differentiators": ["..."], "unique_angles": ["..."], "competitive_advantages": ["..."]}`,
    },
    {
      name: "Trend Analyst",
      prompt: `What industry trends are relevant to this problem space? Return JSON: {"trends": ["..."], "emerging_patterns": ["..."], "future_outlook": "..."}`,
    },
    {
      name: "User Behavior Analyst",
      prompt: `How do users currently cope with this problem? What workarounds exist? Return JSON: {"workarounds": ["..."], "current_workflows": ["..."], "friction_points": ["..."]}`,
    },
    {
      name: "Monetization Analyst",
      prompt: `How could a solution to this problem be monetized? Return JSON: {"models": [{"type": "...", "description": "...", "viability": "..."}], "willingness_to_pay": "..."}`,
    },
    {
      name: "Risk Assessor",
      prompt: `What are the risks of building a solution for this problem? Return JSON: {"technical_risks": ["..."], "market_risks": ["..."], "regulatory_risks": ["..."]}`,
    },
    {
      name: "Scale Analyst",
      prompt: `How big is this problem? How many people experience it? Return JSON: {"scale": "...", "frequency": "...", "economic_impact": "...", "growth_trajectory": "..."}`,
    },
    {
      name: "Integration Analyst",
      prompt: `What systems, tools, and workflows would a solution need to integrate with? Return JSON: {"integrations": [{"system": "...", "importance": "...", "complexity": "..."}]}`,
    },
  ];

  const results = await runPool(
    agents.map((a) => async () => {
      emit({ type: "agent_start", phase: "landscape", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        "You are a market and technology analyst. Use the problem analysis as context. Return ONLY valid JSON.",
        `PROBLEM ANALYSIS:\n${context}\n\n${a.prompt}\n\nORIGINAL TRANSCRIPT:\n${transcript}`
      );
      emit({ type: "agent_done", phase: "landscape", agentName: a.name, data: result });
      return result;
    }),
    10
  );

  emit({ type: "phase_done", phase: "landscape" });
  return results;
}

// ─── PHASE 3: IDEATE ────────────────────────────────────────────────
async function runIdeate(
  clarifyResults: Record<string, unknown>[],
  landscapeResults: Record<string, unknown>[],
  emit: Emit
) {
  emit({ type: "phase_start", phase: "ideate" });
  const context = JSON.stringify({ clarify: clarifyResults, landscape: landscapeResults });

  const agents = Array.from({ length: 10 }, (_, i) => ({
    name: `Solution Architect ${i + 1}`,
    prompt: `You are solution architect #${i + 1} of 10. Each architect must propose a DIFFERENT and UNIQUE approach.

Architect #${i + 1} focus area: ${[
      "Minimal viable web app — simplest thing that works",
      "Data-driven dashboard with analytics",
      "Automation-first — reduce manual work to zero",
      "Mobile-first progressive web app",
      "AI-powered intelligent assistant approach",
      "Marketplace/platform connecting users",
      "Gamification approach — make solving the problem engaging",
      "Integration-heavy — works with existing tools",
      "Community-driven collaborative solution",
      "Enterprise-grade with team features and permissions",
    ][i]}

Return JSON: {"approach": {"name": "...", "description": "... (2-3 paragraphs)", "tech_stack": ["..."], "key_features": ["..."], "complexity": "low|medium|high", "impact": "low|medium|high", "time_to_build": "...", "risks": ["..."], "unique_value": "..."}}`,
  }));

  const results = await runPool(
    agents.map((a) => async () => {
      emit({ type: "agent_start", phase: "ideate", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        "You are a creative product architect. Propose a unique solution approach. Return ONLY valid JSON.",
        `ANALYSIS:\n${context}\n\n${a.prompt}`,
        4096
      );
      emit({ type: "agent_done", phase: "ideate", agentName: a.name, data: result });
      return result;
    }),
    10
  );

  emit({ type: "phase_done", phase: "ideate" });
  return results;
}

// ─── PHASE 4: CHOOSE ────────────────────────────────────────────────
async function runChoose(
  clarifyResults: Record<string, unknown>[],
  landscapeResults: Record<string, unknown>[],
  ideateResults: Record<string, unknown>[],
  emit: Emit
) {
  emit({ type: "phase_start", phase: "choose" });

  const context = JSON.stringify({
    clarify: clarifyResults,
    landscape: landscapeResults,
    approaches: ideateResults,
  });

  const evaluationAgents = [
    {
      name: "Technical Feasibility Judge",
      prompt: `Evaluate each approach for technical feasibility. Score 1-10. Return JSON: {"rankings": [{"name": "...", "score": N, "reasoning": "..."}]}`,
    },
    {
      name: "Impact vs Effort Judge",
      prompt: `Evaluate each approach on impact-to-effort ratio. Score 1-10. Return JSON: {"rankings": [{"name": "...", "score": N, "reasoning": "..."}]}`,
    },
    {
      name: "User Value Judge",
      prompt: `Evaluate each approach on user value and desirability. Score 1-10. Return JSON: {"rankings": [{"name": "...", "score": N, "reasoning": "..."}]}`,
    },
    {
      name: "Innovation Judge",
      prompt: `Evaluate each approach on innovation and differentiation. Score 1-10. Return JSON: {"rankings": [{"name": "...", "score": N, "reasoning": "..."}]}`,
    },
  ];

  const evaluations = await runPool(
    evaluationAgents.map((a) => async () => {
      emit({ type: "agent_start", phase: "choose", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        "You are a critical product evaluator. Be rigorous and objective. Return ONLY valid JSON.",
        `ALL APPROACHES AND ANALYSIS:\n${context}\n\n${a.prompt}`
      );
      emit({ type: "agent_done", phase: "choose", agentName: a.name, data: result });
      return result;
    }),
    4
  );

  // Final decision agent
  emit({ type: "agent_start", phase: "choose", agentName: "Final Decision Maker" });
  const decision = await runJsonAgent<{
    chosen_approach: string;
    justification: string;
    tech_stack: string[];
    key_features: string[];
  }>(
    "Final Decision Maker",
    "You are the final decision maker. Based on all evaluations, pick the BEST approach. Return ONLY valid JSON.",
    `EVALUATIONS:\n${JSON.stringify(evaluations)}\n\nALL APPROACHES:\n${context}\n\nPick the single best approach. Return JSON: {"chosen_approach": "name of approach", "justification": "why this one wins (2-3 sentences)", "tech_stack": ["..."], "key_features": ["top 5 features"]}`
  );
  emit({ type: "agent_done", phase: "choose", agentName: "Final Decision Maker", data: decision });

  emit({ type: "phase_done", phase: "choose" });
  return { evaluations, decision };
}

// ─── PHASE 5: KICKOFF ───────────────────────────────────────────────
async function runKickoff(
  allAnalysis: Record<string, unknown>,
  decision: { chosen_approach: string; justification: string; tech_stack: string[]; key_features: string[] },
  emit: Emit
) {
  emit({ type: "phase_start", phase: "kickoff" });
  const context = JSON.stringify({ analysis: allAnalysis, decision });

  const agents = [
    {
      name: "Product Namer",
      prompt: `Give this product a great name. Short, memorable, relevant. Return JSON: {"product_name": "...", "tagline": "..."}`,
    },
    {
      name: "System Architect",
      prompt: `Design the high-level system architecture for this product. Return JSON: {"architecture": "description of architecture", "components": [{"name": "...", "responsibility": "..."}], "data_flow": "..."}`,
    },
    {
      name: "File Planner",
      prompt: `Plan every file needed to build this product as a complete, working project. Include package.json, config files, source files, components, utilities, styles, README, etc.

Return JSON: {"files": [{"path": "relative/path/to/file.ext", "purpose": "what this file does", "dependencies": ["other files it depends on"]}]}

Be thorough — list EVERY file. A real developer should be able to clone this and run it.`,
    },
    {
      name: "Data Model Designer",
      prompt: `Design all data models, schemas, types, and interfaces needed. Return JSON: {"models": [{"name": "...", "fields": [{"name": "...", "type": "...", "description": "..."}], "relationships": "..."}]}`,
    },
    {
      name: "API Designer",
      prompt: `Design all API endpoints/routes needed. Return JSON: {"endpoints": [{"method": "GET|POST|...", "path": "/...", "description": "...", "request_body": "...", "response": "..."}]}`,
    },
    {
      name: "Manual Task Planner",
      prompt: `Identify everything that CANNOT be auto-generated and requires human action: API keys, environment variables, third-party account setup, domain registration, deployment, database provisioning, etc.

Return JSON: {"manual_tasks": [{"task": "what to do", "reason": "why it can't be automated", "priority": "critical|important|nice-to-have", "instructions": "step by step how to do it"}]}`,
    },
    {
      name: "Testing Strategist",
      prompt: `Plan the testing strategy. Return JSON: {"test_strategy": {"unit_tests": ["..."], "integration_tests": ["..."], "e2e_tests": ["..."], "test_files": [{"path": "...", "tests": "..."}]}}`,
    },
  ];

  const results = await runPool(
    agents.map((a) => async () => {
      emit({ type: "agent_start", phase: "kickoff", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        "You are a senior software architect. Plan meticulously. Return ONLY valid JSON.",
        `FULL CONTEXT:\n${context}\n\n${a.prompt}`,
        8192
      );
      emit({ type: "agent_done", phase: "kickoff", agentName: a.name, data: result });
      return result;
    }),
    7
  );

  emit({ type: "phase_done", phase: "kickoff" });
  return results;
}

// ─── PHASE 6: BUILD ─────────────────────────────────────────────────
async function runBuild(
  allContext: Record<string, unknown>,
  filePlan: { path: string; purpose: string }[],
  emit: Emit
): Promise<ProjectFile[]> {
  emit({ type: "phase_start", phase: "build" });
  const contextStr = JSON.stringify(allContext);

  const files: ProjectFile[] = [];

  const tasks = filePlan.map((file) => async () => {
    emit({ type: "agent_start", phase: "build", agentName: `Builder: ${file.path}` });
    const content = await runAgent(
      `Builder: ${file.path}`,
      `You are an expert software engineer. You are building one file of a larger project.

PROJECT CONTEXT:
${contextStr}

YOUR TASK: Write the complete contents of the file at path "${file.path}".
Purpose: ${file.purpose}

Rules:
- Write ONLY the file contents. No explanation, no markdown fences, no commentary.
- The code must be production-quality, complete, and working.
- Import from other project files using the correct relative paths.
- Follow best practices for the language/framework.
- Include proper error handling and types.
- Make it actually functional — no placeholder TODOs or mock data (unless it's seed data).`,
      `Write the complete contents of: ${file.path}\nPurpose: ${file.purpose}\n\nFull file list for reference:\n${filePlan.map((f) => `${f.path} — ${f.purpose}`).join("\n")}`,
      8192
    );

    // Strip markdown code fences if the model wrapped the output
    const cleaned = content.replace(/^```\w*\s*\n?/, "").replace(/\n?```\s*$/, "");

    const projectFile = { path: file.path, content: cleaned };
    emit({ type: "file", phase: "build", agentName: `Builder: ${file.path}`, data: projectFile });
    emit({ type: "agent_done", phase: "build", agentName: `Builder: ${file.path}` });
    files.push(projectFile);
    return projectFile;
  });

  // Run with concurrency limit to avoid rate limits
  await runPool(tasks, 15);

  emit({ type: "phase_done", phase: "build" });
  return files;
}

// ─── PHASE 7: REVIEW ────────────────────────────────────────────────
async function runReview(
  allContext: Record<string, unknown>,
  files: ProjectFile[],
  emit: Emit
) {
  emit({ type: "phase_start", phase: "review" });
  const filesStr = files.map((f) => `=== ${f.path} ===\n${f.content}`).join("\n\n");

  const agents = [
    {
      name: "Code Quality Reviewer",
      prompt: `Review all files for code quality, bugs, and anti-patterns. Return JSON: {"issues": [{"file": "...", "line": "...", "severity": "critical|warning|info", "description": "..."}], "overall_quality": "1-10", "summary": "..."}`,
    },
    {
      name: "Security Reviewer",
      prompt: `Review all files for security vulnerabilities (XSS, injection, auth issues, secrets, etc). Return JSON: {"vulnerabilities": [{"file": "...", "type": "...", "severity": "critical|high|medium|low", "description": "...", "fix": "..."}], "security_score": "1-10"}`,
    },
    {
      name: "Integration Checker",
      prompt: `Check that all files work together correctly — imports resolve, APIs match, types align, data flows properly. Return JSON: {"issues": [{"files": ["..."], "description": "..."}], "integration_score": "1-10"}`,
    },
    {
      name: "UX Reviewer",
      prompt: `Review the user-facing components for UX quality. Return JSON: {"issues": [{"component": "...", "description": "...", "suggestion": "..."}], "ux_score": "1-10"}`,
    },
    {
      name: "README Generator",
      prompt: `Write a comprehensive README.md for this project. Include: project name, description, features, tech stack, setup instructions, environment variables needed, usage guide, and architecture overview. Return the raw markdown content — no JSON wrapping, just the README text.`,
    },
    {
      name: "Environment Setup Guide",
      prompt: `List ALL environment variables, API keys, service accounts, and external dependencies this project needs. Return JSON: {"env_vars": [{"name": "...", "description": "...", "required": true, "example": "..."}], "external_services": [{"name": "...", "purpose": "...", "setup_url": "..."}]}`,
    },
    {
      name: "Deployment Guide Writer",
      prompt: `Write deployment instructions for this project. Cover local development, staging, and production. Return JSON: {"local": {"steps": ["..."]}, "production": {"platform_recommendation": "...", "steps": ["..."]}, "docker": "Dockerfile contents if applicable"}`,
    },
    {
      name: "Final Manual Task Compiler",
      prompt: `Compile the COMPLETE list of things a developer must do manually to get this project running. Include env vars, API signups, database setup, DNS, deployment, etc. Be exhaustive.

Return JSON: {"manual_tasks": [{"task": "...", "reason": "...", "priority": "critical|important|nice-to-have", "time_estimate": "...", "instructions": "step-by-step"}]}`,
    },
  ];

  const results = await runPool(
    agents.map((a) => async () => {
      emit({ type: "agent_start", phase: "review", agentName: a.name });
      const isReadme = a.name === "README Generator";
      let result: unknown;
      if (isReadme) {
        result = await runAgent(
          a.name,
          "You are a technical writer.",
          `PROJECT CONTEXT:\n${JSON.stringify(allContext)}\n\nALL FILES:\n${filesStr}\n\n${a.prompt}`,
          4096
        );
      } else {
        result = await runJsonAgent<Record<string, unknown>>(
          a.name,
          "You are a senior code reviewer. Be thorough and constructive. Return ONLY valid JSON.",
          `PROJECT CONTEXT:\n${JSON.stringify(allContext)}\n\nALL FILES:\n${filesStr}\n\n${a.prompt}`,
          4096
        );
      }
      emit({ type: "agent_done", phase: "review", agentName: a.name, data: result });
      return { name: a.name, result };
    }),
    8
  );

  emit({ type: "phase_done", phase: "review" });
  return results;
}

// ─── MAIN PIPELINE ──────────────────────────────────────────────────
export async function runPipeline(transcript: string, emit: Emit) {
  resetAgentCounter();

  // Phase 1: Clarify
  const clarifyResults = await runClarify(transcript, emit);

  // Phase 2: Landscape
  const landscapeResults = await runLandscape(transcript, clarifyResults, emit);

  // Phase 3: Ideate
  const ideateResults = await runIdeate(clarifyResults, landscapeResults, emit);

  // Phase 4: Choose
  const { evaluations, decision } = await runChoose(
    clarifyResults,
    landscapeResults,
    ideateResults,
    emit
  );

  // Phase 5: Kickoff
  const allAnalysis = {
    clarify: clarifyResults,
    landscape: landscapeResults,
    ideate: ideateResults,
    evaluations,
    decision,
  };
  const kickoffResults = await runKickoff(allAnalysis, decision, emit);

  // Extract file plan from kickoff results
  const filePlanResult = kickoffResults.find(
    (r) => r && typeof r === "object" && "files" in r
  ) as { files: { path: string; purpose: string }[] } | undefined;

  const filePlan = filePlanResult?.files ?? [];

  // Phase 6: Build
  const fullContext = { ...allAnalysis, kickoff: kickoffResults };
  const files = await runBuild(fullContext, filePlan, emit);

  // Add README from review phase
  // Phase 7: Review
  const reviewResults = await runReview(fullContext, files, emit);

  // Extract README and add it to files
  const readmeResult = reviewResults.find((r) => r.name === "README Generator");
  if (readmeResult && typeof readmeResult.result === "string") {
    files.push({ path: "README.md", content: readmeResult.result });
    emit({ type: "file", phase: "review", agentName: "README Generator", data: { path: "README.md", content: readmeResult.result } });
  }

  // Extract manual tasks
  const taskResult = reviewResults.find((r) => r.name === "Final Manual Task Compiler");
  const manualTasks =
    taskResult && typeof taskResult.result === "object" && taskResult.result !== null && "manual_tasks" in taskResult.result
      ? (taskResult.result as { manual_tasks: { task: string; reason: string }[] }).manual_tasks
      : [];

  emit({ type: "manual_tasks", data: manualTasks });
  emit({ type: "complete", data: { fileCount: files.length, agentCount: 8 + 10 + 10 + 5 + 7 + filePlan.length + 8 } });
}
