import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Podcast to Product",
  description: "Paste a transcript. Get a product. Powered by Claude.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-[var(--card-border)] px-6 py-4">
          <a href="/" className="text-xl font-bold gradient-text">
            Podcast to Product
          </a>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
