/**
 * สำรวจโมเดลที่ key นี้ใช้ได้จริง — พิมพ์เฉพาะชื่อรุ่น (ไม่พิมพ์ API key)
 * ใช้: npm run models:list
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const env = readFileSync(resolve(root, ".env.local"), "utf8");
const key = env
  .match(/^GEMINI_API_KEY=(.*)$/m)?.[1]
  .trim()
  .replace(/^["']|["']$/g, "");

if (!key) {
  console.error("ไม่พบ GEMINI_API_KEY ใน .env.local");
  process.exit(1);
}

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
);
if (!res.ok) {
  console.error(`STATUS ${res.status} — ไม่สามารถสำรวจโมเดลได้`);
  process.exit(1);
}

const data = await res.json();
const names = (data.models || [])
  .filter((m) =>
    (m.supportedGenerationMethods || []).includes("generateContent"),
  )
  .map((m) => String(m.name).replace(/^models\//, ""))
  .filter((name) => name.startsWith("gemini"));

console.log("โมเดลที่ใช้ generateContent ได้:");
for (const name of names) console.log(`  ${name}`);
console.log(`รวม ${names.length} รุ่น`);
