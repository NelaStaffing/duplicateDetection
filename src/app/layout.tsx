import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Duplicate Contact Detection",
  description: "AI-powered duplicate contact detection for legal industry databases",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface">{children}</body>
    </html>
  );
}
