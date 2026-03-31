"use client";

import { useState } from "react";

interface ContentCardProps {
  title: string;
  icon: string;
  content: string | string[];
  markdown?: boolean;
  list?: boolean;
  className?: string;
}

export function ContentCard({
  title,
  icon,
  content,
  markdown,
  list,
  className = "",
}: ContentCardProps) {
  const [copied, setCopied] = useState(false);

  const textContent = Array.isArray(content) ? content.join("\n") : content;

  function handleCopy() {
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className={`bg-[var(--card)] border border-[var(--card-border)] rounded-xl overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--card-border)]">
        <h2 className="font-semibold flex items-center gap-2">
          <span>{icon}</span> {title}
        </h2>
        <button
          onClick={handleCopy}
          className="text-xs px-3 py-1.5 rounded-md bg-[var(--bg)] border border-[var(--card-border)] hover:border-[var(--accent)] transition-colors text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <div className="p-5 text-sm leading-relaxed max-h-[500px] overflow-y-auto">
        {list && Array.isArray(content) ? (
          <ul className="space-y-2">
            {content.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[var(--accent)] shrink-0">-</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : markdown ? (
          <div
            className="prose prose-invert prose-sm max-w-none [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_li]:mb-1 [&_strong]:font-semibold [&_em]:italic [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--accent)] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-[var(--muted)]"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(textContent) }}
          />
        ) : (
          <p className="whitespace-pre-wrap">{textContent}</p>
        )}
      </div>
    </div>
  );
}

function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[hublop])(.+)$/gm, "<p>$1</p>");
}
