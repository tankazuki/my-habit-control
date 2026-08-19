import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NavHeader } from "@/components/layout/NavHeader";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { SyncProvider } from "@/lib/sync";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "習慣化ダッシュボード",
  description: "運動・学習・副業・生活リズム・食事の習慣を記録・可視化する個人用ダッシュボード",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <SyncProvider>
            <NavHeader />
            <main className="flex flex-1 flex-col">{children}</main>
          </SyncProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
