import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "家族タスク報告",
  description: "家事タスクの完了報告文面をすばやく作るWebアプリ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body>{children}</body>
    </html>
  );
}
