import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TokenPilot — LLM Cost Intelligence",
  description:
    "Describe your LLM workload in plain English and get a deterministic cost optimization report across 6 providers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#060913] text-slate-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}