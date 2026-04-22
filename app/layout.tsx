import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biotech BD Tracker",
  description: "Daily feed of interventional biotech trials with hiring signals",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-navy-base text-slate-200">{children}</body>
    </html>
  );
}
