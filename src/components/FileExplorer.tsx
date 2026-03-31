"use client";

import { useState } from "react";

interface ProjectFile {
  path: string;
  content: string;
}

export function FileExplorer({ files }: { files: ProjectFile[] }) {
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [copied, setCopied] = useState(false);

  // Group files by directory
  const tree: Record<string, ProjectFile[]> = {};
  for (const file of files) {
    const dir = file.path.includes("/")
      ? file.path.substring(0, file.path.lastIndexOf("/"))
      : ".";
    if (!tree[dir]) tree[dir] = [];
    tree[dir].push(file);
  }

  const dirs = Object.keys(tree).sort();

  function handleCopy(content: string) {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadFile(file: ProjectFile) {
    const blob = new Blob([file.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.path.split("/").pop() || "file";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--muted)]">
        <p className="text-sm">Files will appear here as they are built...</p>
      </div>
    );
  }

  return (
    <div className="flex gap-4 h-[600px]">
      {/* File tree sidebar */}
      <div className="w-72 shrink-0 bg-[var(--card)] border border-[var(--card-border)] rounded-xl overflow-y-auto">
        <div className="px-4 py-3 border-b border-[var(--card-border)] text-sm font-semibold">
          Project Files ({files.length})
        </div>
        <div className="p-2">
          {dirs.map((dir) => (
            <div key={dir} className="mb-2">
              <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider px-2 py-1">
                {dir === "." ? "root" : dir}
              </div>
              {tree[dir].map((file) => {
                const filename = file.path.split("/").pop() || file.path;
                const isSelected = selectedFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFile(file)}
                    className={`w-full text-left px-3 py-1.5 rounded-md text-xs truncate cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--fg)] hover:bg-[var(--bg)]"
                    }`}
                  >
                    {filename}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* File content viewer */}
      <div className="flex-1 bg-[var(--card)] border border-[var(--card-border)] rounded-xl overflow-hidden flex flex-col">
        {selectedFile ? (
          <>
            <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--card-border)]">
              <span className="text-sm font-mono text-[var(--muted)]">
                {selectedFile.path}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(selectedFile.content)}
                  className="text-xs px-3 py-1 rounded-md border border-[var(--card-border)] hover:border-[var(--accent)] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  onClick={() => handleDownloadFile(selectedFile)}
                  className="text-xs px-3 py-1 rounded-md border border-[var(--card-border)] hover:border-[var(--accent)] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
                >
                  Download
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-5 text-xs font-mono leading-relaxed text-[var(--fg)]">
              <code>{selectedFile.content}</code>
            </pre>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[var(--muted)] text-sm">
            Select a file to view its contents
          </div>
        )}
      </div>
    </div>
  );
}
