import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MUSE LAB｜本地妆发建议与教程搜索",
  description: "在当前设备分析面部比例，查看妆容、发型和脸周修饰建议与教程入口。",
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
