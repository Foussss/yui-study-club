import type { Metadata } from "next";
import { Anuphan, Plus_Jakarta_Sans } from "next/font/google";
import "katex/dist/katex.min.css"; // <--- 1. เพิ่มบรรทัดนี้เพื่อโหลดสไตล์ของสมการ KaTeX
import "./globals.css";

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

export const metadata: Metadata = {
  title: "Yui AI — แชตกับน้องยูอิ",
  description: "AI Chatbot สไตล์ Liquid Glass",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="dark">
      <body
        className={`${anuphan.variable} ${jakarta.variable} font-sans bg-black text-white antialiased selection:bg-pink-500 selection:text-white`}
        style={{ fontFamily: "var(--font-anuphan), var(--font-jakarta), sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
