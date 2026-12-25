import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MatruVani Reader — Native-Language Reading & Audio Recall",
  description:
    "Read and listen to any book in your native Indian language, apply a Smart AI Twist, and lock in memory with Sarvam AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF7F2] text-[#1E1B18] antialiased">
        {children}
      </body>
    </html>
  );
}
