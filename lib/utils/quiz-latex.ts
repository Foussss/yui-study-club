/**
 * ซ่อมสูตรที่โมเดลส่งมาผิดบ่อย (พบจากการเทสจริง):
 * - backslash หาย: `rac{...}` / `frac{...}` แทน `\frac{...}`, `x eq -2` แทน `x \neq -2`
 * - ตัวเลือกใช้ $$ แทน $ ทำให้ MathJax typeset ไม่ตรง
 *
 * ใช้ร่วมกันระหว่าง /api/quiz และ scripts/prompt-eval.mjs
 */
export function sanitizeQuizLatex(text: string): string {
  return text
    .replace(/(^|[^\\A-Za-z])rac(?=\s*\{)/g, "$1\\frac")
    .replace(/(^|[^\\A-Za-z])frac(?=\s*\{)/g, "$1\\frac")
    .replace(/(^|[^\\A-Za-z])eq(?=\s*-)/g, "$1\\neq")
    .replace(/\$\$/g, "$");
}
