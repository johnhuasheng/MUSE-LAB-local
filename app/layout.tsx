import type { Metadata } from "next";
import "./globals.css";
import "./workspace-v2.css";
import "./workspace-modern.css";

export const metadata: Metadata = {
  title: "MUSE LAB｜发现妆发 · 我的试妆 · 图文教程",
  description: "浏览妆发灵感、收藏喜欢的风格，上传照片建立个人方案，并查看图文步骤与来源教程。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head><meta name="muse-lab-instance" content="local" /></head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
