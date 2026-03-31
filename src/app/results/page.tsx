"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ContentCard } from "@/components/ContentCard";

interface Products {
  title: string;
  summary: string;
  blog_post: string;
  key_takeaways: string[];
  show_notes: string;
  social_posts: {
    twitter: string;
    linkedin: string;
    threads: string;
  };
  action_items: string[];
  quotes: string[];
}

export default function ResultsPage() {
  const [products, setProducts] = useState<Products | null>(null);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem("generated");
    if (!stored) {
      router.push("/");
      return;
    }
    setProducts(JSON.parse(stored));
  }, [router]);

  if (!products) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold">{products.title}</h1>
          <p className="text-[var(--muted)] mt-2">{products.summary}</p>
        </div>
        <button
          onClick={() => router.push("/")}
          className="shrink-0 px-5 py-2.5 rounded-lg border border-[var(--card-border)] text-sm hover:bg-[var(--card)] transition-colors cursor-pointer"
        >
          New Transcript
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ContentCard
          title="Blog Post"
          icon="📝"
          content={products.blog_post}
          markdown
          className="md:col-span-2"
        />

        <ContentCard
          title="Key Takeaways"
          icon="💡"
          content={products.key_takeaways}
          list
        />

        <ContentCard
          title="Action Items"
          icon="✅"
          content={products.action_items}
          list
        />

        <ContentCard
          title="Show Notes"
          icon="📋"
          content={products.show_notes}
          markdown
          className="md:col-span-2"
        />

        <ContentCard
          title="Twitter / X"
          icon="🐦"
          content={products.social_posts.twitter}
        />

        <ContentCard
          title="LinkedIn"
          icon="💼"
          content={products.social_posts.linkedin}
        />

        <ContentCard
          title="Threads"
          icon="🧵"
          content={products.social_posts.threads}
        />

        <ContentCard
          title="Notable Quotes"
          icon="💬"
          content={products.quotes}
          list
        />
      </div>
    </div>
  );
}
