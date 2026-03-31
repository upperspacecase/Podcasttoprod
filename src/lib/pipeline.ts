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
// Kickoff runs in two sub-steps:
//   5a: Parallel planning agents (architecture, file plan, data models, etc.)
//   5b: Sequential CONTRACT agent that takes ALL planning outputs and produces
//       a single binding contract (every type, interface, function signature,
//       import path, API route shape) that all build agents MUST follow.

interface KickoffOutput {
  planningResults: Record<string, unknown>[];
  contract: string; // The full binding contract text
}

async function runKickoff(
  allAnalysis: Record<string, unknown>,
  decision: { chosen_approach: string; justification: string; tech_stack: string[]; key_features: string[] },
  emit: Emit
): Promise<KickoffOutput> {
  emit({ type: "phase_start", phase: "kickoff" });
  const context = JSON.stringify({ analysis: allAnalysis, decision });

  // ── 5a: parallel planning agents ──
  const planningAgents = [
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

  const planningResults = await runPool(
    planningAgents.map((a) => async () => {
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

  // ── 5b: Contract Generator (sequential — needs all planning outputs) ──
  emit({ type: "agent_start", phase: "kickoff", agentName: "Contract Generator" });

  const contract = await runAgent(
    "Contract Generator",
    `You are a principal software engineer. Your job is to produce a BINDING CONTRACT that every file-building agent in the next phase MUST follow exactly.

The contract ensures that files built by independent agents are perfectly compatible — no mismatched imports, no conflicting types, no inconsistent API shapes.`,
    `FULL PROJECT PLAN:\n${JSON.stringify({ context: allAnalysis, decision, planning: planningResults })}

Based on ALL planning outputs above, produce the BINDING CONTRACT. It must include:

1. SHARED TYPES & INTERFACES
   Write out every TypeScript interface/type used across more than one file. Include ALL fields with exact types. These are canonical — every agent must use them verbatim.

2. FUNCTION SIGNATURES
   For every exported function/method across the project, specify: file path, function name, parameters (name + type), return type. Every file that imports a function must use this exact signature.

3. IMPORT MAP
   For every file, list its exact imports: what it imports, from which path, using what import style (default vs named). Use the exact paths from the file plan.

4. API CONTRACTS
   For every API endpoint: exact route path, HTTP method, request body shape (with TypeScript type), response body shape (with TypeScript type), status codes.

5. ENVIRONMENT VARIABLES
   Every env var name, its type, whether required or optional, which files use it.

6. FILE-TO-FILE DEPENDENCIES
   A dependency graph: for each file, which other project files it depends on and what it uses from them.

7. NAMING CONVENTIONS
   Variable naming style (camelCase, snake_case), file naming style, component naming style, CSS class naming approach.

8. STATE SHAPE
   If using any state management (React state, stores, context, database), define the exact shape of all state objects.

Write the contract as a clear, structured document. Use code blocks for types and signatures. This is the SINGLE SOURCE OF TRUTH — no agent may deviate from it.`,
    16000
  );

  emit({ type: "agent_done", phase: "kickoff", agentName: "Contract Generator", data: { contract_length: contract.length } });
  emit({ type: "phase_done", phase: "kickoff" });

  return { planningResults, contract };
}

// ─── PHASE 6: BUILD ─────────────────────────────────────────────────
// Every build agent receives the binding contract and must conform to it.
async function runBuild(
  allContext: Record<string, unknown>,
  filePlan: { path: string; purpose: string; dependencies?: string[] }[],
  contract: string,
  emit: Emit
): Promise<ProjectFile[]> {
  emit({ type: "phase_start", phase: "build" });

  const files: ProjectFile[] = [];
  const fileListStr = filePlan.map((f) => `${f.path} — ${f.purpose}`).join("\n");

  const tasks = filePlan.map((file) => async () => {
    const depsList = file.dependencies?.length
      ? `\nThis file depends on: ${file.dependencies.join(", ")}`
      : "";

    emit({ type: "agent_start", phase: "build", agentName: `Builder: ${file.path}` });
    const content = await runAgent(
      `Builder: ${file.path}`,
      `You are an expert software engineer building one file of a larger project.

═══════════════════════════════════════════════════════════════
BINDING CONTRACT — YOU MUST FOLLOW THIS EXACTLY
═══════════════════════════════════════════════════════════════
${contract}
═══════════════════════════════════════════════════════════════

The contract above is the SINGLE SOURCE OF TRUTH for this project.
- Use the EXACT type definitions from the contract.
- Use the EXACT import paths from the contract.
- Use the EXACT function signatures from the contract.
- Use the EXACT API route shapes from the contract.
- Use the EXACT environment variable names from the contract.
- Do NOT invent new types, rename fields, or change signatures.
- If the contract specifies an import path, use that path verbatim.

Rules:
- Write ONLY the file contents. No explanation, no markdown fences, no commentary.
- The code must be production-quality, complete, and working.
- Follow best practices for the language/framework.
- Include proper error handling.
- Make it actually functional — no placeholder TODOs or mock data (unless it's seed data).`,
      `Write the complete contents of: ${file.path}
Purpose: ${file.purpose}${depsList}

Full file list for reference:
${fileListStr}`,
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

  await runPool(tasks, 15);

  emit({ type: "phase_done", phase: "build" });
  return files;
}

// ─── PHASE 6.5: RECONCILE ───────────────────────────────────────────
// After all files are built, reconciliation agents get ALL files and fix
// cross-file issues: broken imports, type mismatches, API contract drift,
// inconsistent naming, missing exports.
async function runReconcile(
  files: ProjectFile[],
  contract: string,
  emit: Emit
): Promise<ProjectFile[]> {
  emit({ type: "phase_start", phase: "reconcile" });
  const allFilesStr = files.map((f) => `=== ${f.path} ===\n${f.content}`).join("\n\n");

  // Step 1: Diagnosis agents run in parallel to find all issues
  const diagnosisAgents = [
    {
      name: "Import Resolver",
      prompt: `Check every import/require statement across all files. For each one, verify:
1. The target file exists in the file list
2. The imported symbol is actually exported from that file
3. The import path is correct (relative paths, index files, etc.)

Return JSON: {"broken_imports": [{"file": "...", "import_line": "...", "issue": "...", "fix": "the corrected import line"}], "missing_exports": [{"file": "...", "symbol": "...", "needed_by": "..."}]}`,
    },
    {
      name: "Type Consistency Checker",
      prompt: `Compare every type/interface usage across files against the binding contract. Find:
1. Types that differ from the contract definition
2. Function calls with wrong argument types
3. Properties accessed that don't exist on the type
4. Return types that don't match

Return JSON: {"type_mismatches": [{"file": "...", "location": "...", "expected": "...", "actual": "...", "fix": "..."}]}`,
    },
    {
      name: "API Contract Checker",
      prompt: `Verify that frontend API calls match backend route handlers exactly:
1. URL paths match
2. HTTP methods match
3. Request body shapes match
4. Response body shapes match
5. Status codes handled correctly

Return JSON: {"api_mismatches": [{"frontend_file": "...", "backend_file": "...", "issue": "...", "fix": "..."}]}`,
    },
    {
      name: "Naming Convention Checker",
      prompt: `Check for inconsistent naming across files:
1. Same concept named differently in different files
2. Env var names used inconsistently
3. Route paths with inconsistent patterns
4. Component props that don't match their usage

Return JSON: {"naming_issues": [{"files": ["..."], "issue": "...", "fix": "..."}]}`,
    },
  ];

  const diagnoses = await runPool(
    diagnosisAgents.map((a) => async () => {
      emit({ type: "agent_start", phase: "reconcile", agentName: a.name });
      const result = await runJsonAgent<Record<string, unknown>>(
        a.name,
        `You are a code integration specialist. You have ALL project files and the binding contract. Find cross-file issues.\n\nBINDING CONTRACT:\n${contract}`,
        `ALL PROJECT FILES:\n${allFilesStr}\n\n${a.prompt}`,
        4096
      );
      emit({ type: "agent_done", phase: "reconcile", agentName: a.name, data: result });
      return result;
    }),
    4
  );

  // Step 2: Check if there are any issues to fix
  const allIssues = JSON.stringify(diagnoses);
  const hasIssues = allIssues.length > 100; // More than just empty arrays

  if (!hasIssues) {
    emit({ type: "phase_done", phase: "reconcile" });
    return files;
  }

  // Step 3: Fix agents — one per file that has issues, gets ALL files for context
  // First, figure out which files need fixes
  emit({ type: "agent_start", phase: "reconcile", agentName: "Fix Planner" });
  const fixPlan = await runJsonAgent<{ files_to_fix: string[] }>(
    "Fix Planner",
    "You are a code integration specialist. Return ONLY valid JSON.",
    `DIAGNOSED ISSUES:\n${allIssues}\n\nWhich files need to be modified to fix these issues? Return JSON: {"files_to_fix": ["path/to/file1", "path/to/file2"]}

Only list files that actually need changes. Do NOT list files that are fine.`
  );
  emit({ type: "agent_done", phase: "reconcile", agentName: "Fix Planner", data: fixPlan });

  const filesToFix = fixPlan.files_to_fix || [];

  // Step 4: Parallel fix agents
  const fixTasks = filesToFix.map((filePath) => async () => {
    const original = files.find((f) => f.path === filePath);
    if (!original) return null;

    emit({ type: "agent_start", phase: "reconcile", agentName: `Fixer: ${filePath}` });
    const fixed = await runAgent(
      `Fixer: ${filePath}`,
      `You are a code integration specialist. You must fix a file to resolve cross-file issues.

BINDING CONTRACT:
${contract}

DIAGNOSED ISSUES:
${allIssues}

ALL PROJECT FILES (for reference):
${allFilesStr}`,
      `Rewrite the file "${filePath}" to fix ALL diagnosed issues that affect it.

CURRENT CONTENTS OF ${filePath}:
${original.content}

Rules:
- Output ONLY the complete fixed file contents. No explanation, no markdown fences.
- Fix ONLY the issues diagnosed. Do not rewrite unrelated code.
- Ensure all imports resolve to actual exports in other files.
- Ensure all types match the binding contract.
- Ensure all API calls match the backend routes.
- If no issues actually affect this file, output the original contents unchanged.`,
      8192
    );

    const cleaned = fixed.replace(/^```\w*\s*\n?/, "").replace(/\n?```\s*$/, "");
    const fixedFile = { path: filePath, content: cleaned };
    emit({ type: "file", phase: "reconcile", agentName: `Fixer: ${filePath}`, data: fixedFile });
    emit({ type: "agent_done", phase: "reconcile", agentName: `Fixer: ${filePath}` });
    return fixedFile;
  });

  const fixedFiles = (await runPool(fixTasks, 10)).filter(Boolean) as ProjectFile[];

  // Merge fixed files back
  const fixedPaths = new Set(fixedFiles.map((f) => f.path));
  const mergedFiles = files.map((f) =>
    fixedPaths.has(f.path) ? fixedFiles.find((ff) => ff.path === f.path)! : f
  );

  emit({ type: "phase_done", phase: "reconcile" });
  return mergedFiles;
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

  // Phase 5: Kickoff (planning + binding contract)
  const allAnalysis = {
    clarify: clarifyResults,
    landscape: landscapeResults,
    ideate: ideateResults,
    evaluations,
    decision,
  };
  const { planningResults, contract } = await runKickoff(allAnalysis, decision, emit);

  // Extract file plan from kickoff results
  const filePlanResult = planningResults.find(
    (r) => r && typeof r === "object" && "files" in r
  ) as { files: { path: string; purpose: string; dependencies?: string[] }[] } | undefined;

  const filePlan = filePlanResult?.files ?? [];

  // Phase 6: Build (contract-driven)
  const fullContext = { ...allAnalysis, kickoff: planningResults };
  let files = await runBuild(fullContext, filePlan, contract, emit);

  // Phase 6.5: Reconcile (fix cross-file issues)
  files = await runReconcile(files, contract, emit);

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

  // Count: 8 clarify + 10 landscape + 10 ideate + 5 choose + 8 kickoff (7 planning + 1 contract)
  //        + filePlan.length build + ~5-10 reconcile + 8 review
  const totalAgents = 8 + 10 + 10 + 5 + 8 + filePlan.length + 8;
  emit({ type: "complete", data: { fileCount: files.length, agentCount: totalAgents } });
}
