"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";
import { MathJax } from "better-react-mathjax";

type MarkdownProps = {
  children: string;
  /**
   * โหมด inline: ใช้ภายในประโยค/ปุ่ม (เช่น ตัวเลือก Quiz)
   * ไม่ห่อด้วย <div>/<p> และสืบทอดขนาด+สีตัวอักษรจากองค์ประกอบรอบข้าง
   */
  inline?: boolean;
};

/**
 * Markdown + MathJax v4 (STIX Two Math แบบ native)
 * - $...$ = inline math, $$...$$ = display math (ตั้งค่าใน MathJaxProvider)
 * - dynamic จำเป็นสำหรับข้อความแชตที่สตรีมเข้ามา: MathJax จะ typeset ใหม่ทุกครั้ง
 *   ที่เนื้อหาเปลี่ยน แม้ใน production (ค่าเริ่มต้นของ better-react-mathjax
 *   จะเป็น true เฉพาะตอน dev)
 */
export const Markdown = memo(function Markdown({
  children,
  inline = false,
}: MarkdownProps) {
  return (
    <MathJax
      dynamic
      inline={inline}
      className={inline ? "markdown markdown-inline" : "markdown"}
    >
      <ReactMarkdown
        components={
          inline
            ? {
                p: ({ node: _node, ...props }) => {
                  void _node;
                  return <span {...props} />;
                },
              }
            : undefined
        }
      >
        {children}
      </ReactMarkdown>
    </MathJax>
  );
});
