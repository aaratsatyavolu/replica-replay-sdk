import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Replica - AI-Powered A/B Test Simulation",
  description: "Simulate A/B tests with AI-powered user agents before you ship",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
