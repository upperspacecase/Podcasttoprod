import Anthropic from "@anthropic-ai/sdk";

let anthropic: Anthropic | null = null;

function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local and restart the dev server."
    );
  }
  if (!anthropic) {
    anthropic = new Anthropic();
  }
  return anthropic;
}

let agentCounter = 0;

export function nextAgentId(): string {
  return `agent-${++agentCounter}`;
}

export function resetAgentCounter() {
  agentCounter = 0;
}

export async function runAgent(
  name: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 4096
): Promise<string> {
  const client = getClient();
  const message = await client.messages.create({
    model: "claude-sonnet-4-6-20250514",
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });
  return message.content[0].type === "text" ? message.content[0].text : "";
}

export async function runJsonAgent<T>(
  name: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 4096
): Promise<T> {
  const raw = await runAgent(name, systemPrompt, userPrompt, maxTokens);
  // Strip markdown code fences if present
  const cleaned = raw.replace(/^```(?:json)?\s*\n?/m, "").replace(/\n?```\s*$/m, "");
  return JSON.parse(cleaned) as T;
}

// Run agents in parallel with a concurrency limit
export async function runPool<T>(
  tasks: (() => Promise<T>)[],
  concurrency: number
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const index = nextIndex++;
      results[index] = await tasks[index]();
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, tasks.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}
