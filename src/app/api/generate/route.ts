import { NextRequest } from "next/server";
import { runPipeline } from "@/lib/pipeline";
import type { PipelineEvent } from "@/lib/types";

export const maxDuration = 300; // 5 min max for long pipeline

export async function POST(request: NextRequest) {
  // Pre-flight check: fail fast if API key is missing
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      JSON.stringify({
        error:
          "ANTHROPIC_API_KEY is not configured. Add it to .env.local and restart the server.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const { transcript } = await request.json();

  if (!transcript || typeof transcript !== "string") {
    return new Response(JSON.stringify({ error: "Transcript is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (transcript.length < 50) {
    return new Response(
      JSON.stringify({ error: "Transcript is too short." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function emit(event: PipelineEvent) {
        const data = JSON.stringify(event);
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      }

      try {
        await runPipeline(transcript, emit);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Pipeline failed";
        // Emit a fatal error event that the frontend can display
        emit({
          type: "agent_error",
          phase: "pipeline",
          agentName: "Pipeline",
          data: { error: message },
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
