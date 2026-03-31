import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const anthropic = new Anthropic();

const SYSTEM_PROMPT = `You are an expert content strategist. Given a podcast or meeting transcript, you generate production-ready content products.

Return a JSON object with these exact keys:

{
  "title": "A compelling title derived from the main topic",
  "summary": "A 2-3 sentence executive summary of the conversation",
  "blog_post": "A well-structured blog post (800-1200 words) in markdown format with headers, written in an engaging style that captures the key insights from the conversation",
  "key_takeaways": ["Array of 5-8 concise key takeaways/insights"],
  "show_notes": "Formatted show notes with topics discussed, timestamps if available, and resources mentioned — in markdown",
  "social_posts": {
    "twitter": "A punchy tweet-length post (under 280 chars) with relevant hashtags",
    "linkedin": "A professional LinkedIn post (2-3 paragraphs) that drives engagement",
    "threads": "A Threads/Instagram-style post that's conversational and engaging"
  },
  "action_items": ["Array of specific, actionable next steps mentioned or implied in the conversation"],
  "quotes": ["Array of 3-5 notable/quotable statements from the transcript"]
}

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
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Here is the transcript to convert into content products:\n\n${transcript}`,
        },
      ],
    });

    const text =
      message.content[0].type === "text" ? message.content[0].text : "";

    const products = JSON.parse(text);

    return NextResponse.json(products);
  } catch (err) {
    console.error("Generation error:", err);

    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Failed to parse generated content. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Failed to generate products. Check your API key and try again." },
      { status: 500 }
    );
  }
}
