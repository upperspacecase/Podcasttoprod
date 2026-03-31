"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

interface Product {
  problem: string;
  product_name: string;
  product_description: string;
  html: string;
}

export default function ResultsPage() {
  const [product, setProduct] = useState<Product | null>(null);
  const [copied, setCopied] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem("generated");
    if (!stored) {
      router.push("/");
      return;
    }
    setProduct(JSON.parse(stored));
  }, [router]);

  useEffect(() => {
    if (product?.html && iframeRef.current) {
      const blob = new Blob([product.html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      iframeRef.current.src = url;
      return () => URL.revokeObjectURL(url);
    }
  }, [product]);

  function handleCopyHTML() {
    if (!product) return;
    navigator.clipboard.writeText(product.html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    if (!product) return;
    const blob = new Blob([product.html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${product.product_name.toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!product) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-start justify-between mb-8 gap-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">{product.product_name}</h1>
          <p className="text-[var(--muted)] mt-2 text-sm">
            {product.product_description}
          </p>
          <div className="mt-3 inline-flex items-center gap-2 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-lg px-3 py-1.5 text-xs text-[var(--accent)]">
            <span className="font-medium">Problem identified:</span>{" "}
            {product.problem}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleCopyHTML}
            className="px-4 py-2 rounded-lg border border-[var(--card-border)] text-sm hover:bg-[var(--card)] transition-colors cursor-pointer"
          >
            {copied ? "Copied!" : "Copy HTML"}
          </button>
          <button
            onClick={handleDownload}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm transition-colors cursor-pointer"
          >
            Download
          </button>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 rounded-lg border border-[var(--card-border)] text-sm hover:bg-[var(--card)] transition-colors cursor-pointer"
          >
            New Transcript
          </button>
        </div>
      </div>

      {/* Live Product */}
      <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--card-border)] bg-[var(--bg)]">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
            <div className="w-3 h-3 rounded-full bg-[#28c840]" />
          </div>
          <span className="text-xs text-[var(--muted)] ml-2">
            {product.product_name} — Live Preview
          </span>
        </div>
        <iframe
          ref={iframeRef}
          sandbox="allow-scripts"
          className="w-full bg-white"
          style={{ height: "70vh", border: "none" }}
          title={product.product_name}
        />
      </div>
    </div>
  );
}
