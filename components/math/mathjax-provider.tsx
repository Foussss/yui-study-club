"use client";

import { MathJaxContext, type MathJax4Config } from "better-react-mathjax";

/**
 * MathJax v4 + STIX Two Math (native font), self-hosted from /public/mathjax.
 * No CDN dependency at runtime; font metrics (spacing, primes, limits) come
 * from MathJax itself — no CSS font-family overrides needed.
 */
const MATHJAX_SRC = "/mathjax/tex-mml-chtml-nofont.js";

const config: MathJax4Config = {
  loader: {
    paths: {
      mathjax: "/mathjax",
      fonts: "/mathjax",
    },
  },
  tex: {
    inlineMath: [["$", "$"]],
    displayMath: [["$$", "$$"]],
    processEscapes: true,
  },
  output: {
    font: "mathjax-stix2",
    // สมการที่ใหญ่ขึ้นยังอยู่ในกรอบข้อความได้ (เหมือน overflow-x:auto เดิมของ KaTeX)
    displayOverflow: "scroll",
  },
  // ปิด contextual menu/explorer ของ MathJax v4 — การกดสมการไม่ควรเสียบ
  // mjx-speech-container/ไอคอน ⓘ/highlight สีม่วงลงในแชต (และกัน SRE worker error)
  options: {
    enableMenu: false,
    enableExplorer: false,
    enableExplorerHelp: false,
    // combined component ของ v4 เซ็ต enableExplorer=true ทับ config ด้านบน
    // → ต้องปิดผ่าน menu settings ด้วย (menu ส่งค่าทับ explorer ตอนโหลด)
    menuOptions: {
      settings: {
        speech: false,
        braille: false,
        enrich: false,
        inTabOrder: false,
      },
    },
  },
  // Let <MathJax dynamic> own typesetting — avoids double passes while chat streams.
  startup: {
    typeset: false,
  },
};

export function MathJaxProvider({ children }: { children: React.ReactNode }) {
  return (
    <MathJaxContext version={4} src={MATHJAX_SRC} config={config}>
      {children}
    </MathJaxContext>
  );
}
