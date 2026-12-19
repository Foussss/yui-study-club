import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Anuphan, Plus_Jakarta_Sans, Sriracha } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-anuphan",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const sriracha = Sriracha({
  subsets: ["thai", "latin"],
  weight: "400",
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "Yui Study Club — ชมรมติวส่วนตัวของยูอิ",
  description:
    "ถามการบ้านได้ทุกวิชา ติวเตอร์ซึนเดเระอธิบายทีละขั้น พร้อมสมการสวย ๆ และประวัติการเรียนของตัวเอง",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="dark" suppressHydrationWarning data-theme="dark">
      <body
        className={`${anuphan.variable} ${jakarta.variable} ${sriracha.variable} font-sans bg-background text-foreground antialiased selection:bg-pink-500 selection:text-white`}
        style={{
          fontFamily: "var(--font-anuphan), var(--font-jakarta), sans-serif",
        }}
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  );
}
