import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Notes",
  description: "Notițe generate cu AI — Proiect Cloud Computing",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ro">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
