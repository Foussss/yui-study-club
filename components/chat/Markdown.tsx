"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

type MarkdownProps = {
  children: string;
  /**
   * โหมด inline: ใช้ภายในประโยค/ปุ่ม (เช่น ตัวเลือก Quiz)
   * ไม่ห่อด้วย <div>/<p> และสืบทอดขนาด+สีตัวอักษรจากองค์ประกอบรอบข้าง
   */
  inline?: boolean;
};

const KATEX_OPTIONS = {
  strict: false as const,
  throwOnError: false,
  errorColor: "currentColor",
};

export function Markdown({ children, inline = false }: MarkdownProps) {
  if (inline) {
    return (
      <span className="markdown markdown-inline">
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[[rehypeKatex, KATEX_OPTIONS]]}
          components={{
            p: ({ node: _node, ...props }) => {
              void _node;
              return <span {...props} />;
            },
          }}
        >
          {children}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, KATEX_OPTIONS]]}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
