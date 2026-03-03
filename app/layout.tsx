import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import FarcasterReady from "./components/FarcasterReady";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Creator Vault",
  description: "Stake creator tokens. Earn rewards. Unlock access.",
  other: {
    'base:app_id': '69a5fa65a0fdf68983d307bd',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geist.variable} ${geistMono.variable} antialiased`}>
        <Providers><FarcasterReady />{children}</Providers>
      </body>
    </html>
  );
}
