import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const anthropic = new Anthropic();

const SYSTEM_PROMPT = `You are a product engineer. You receive podcast or meeting transcripts and your job is to:

1. IDENTIFY the core problem, pain point, or need being discussed
2. BUILD a complete, self-contained digital tool that solves that problem

You must return a JSON object with exactly these keys:

{
  "problem": "One sentence describing the core problem identified in the transcript",
  "product_name": "A short, catchy name for the tool",
  "product_description": "One paragraph explaining what the tool does and who it's for",
  "html": "A COMPLETE, self-contained HTML document (with embedded CSS and JavaScript) that is a fully functional digital tool solving the identified problem"
}

Rules for the HTML tool:
- It MUST be a single, complete HTML file with <!DOCTYPE html>, embedded <style> and <script> tags
- It MUST be interactive — not a static page. It should have inputs, buttons, calculations, visualizations, or other dynamic behavior
- It should be polished: clean modern UI, responsive, good typography, pleasant color scheme
- It should actually WORK — real logic, real calculations, real functionality
- Use vanilla HTML/CSS/JS only (no external dependencies or CDN links)
- The tool should be immediately usable with no setup required
- Make it genuinely useful — something someone would bookmark and come back to

Examples of what you might build:
- Podcast about budgeting struggles → An interactive budget calculator/planner
- Meeting about project delays → A project timeline estimator with risk assessment
- Podcast about sleep problems → A sleep schedule optimizer tool
- Meeting about hiring → An interview scorecard builder
- Podcast about fitness → A workout plan generator
- Meeting about customer churn → A churn risk calculator

Think creatively. The tool should directly address the specific problem discussed, not be generic.

IMPORTANT: Return ONLY valid JSON. No markdown code fences. No explanation outside the JSON.`;

export async function POST(request: NextRequest) {
  try {
    const { transcript } = await request.json();

    if (!transcript || typeof transcript !== "string") {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 }
      );
    }

    if (transcript.length < 50) {
      return NextResponse.json(
        { error: "Transcript is too short. Paste a longer transcript." },
        { status: 400 }
      );
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Here is the transcript. Identify the core problem and build a digital tool that solves it:\n\n${transcript}`,
        },
      ],
    });

    const text =
      message.content[0].type === "text" ? message.content[0].text : "";

    const product = JSON.parse(text);

    if (!product.html || !product.problem || !product.product_name) {
      return NextResponse.json(
        { error: "Generated product was incomplete. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(product);
  } catch (err) {
    console.error("Generation error:", err);

    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Failed to parse generated product. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Failed to generate product. Check your API key and try again.",
      },
      { status: 500 }
    );
  }
}
