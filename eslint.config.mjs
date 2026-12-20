import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // snapshot ของเวอร์ชันเก่า ไม่ต้อง lint
    "legacy/**",
    // vendor assets ของ MathJax (self-hosted) ไม่ต้อง lint
    "public/mathjax/**",
  ]),
]);

export default eslintConfig;
