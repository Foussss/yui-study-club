/**
 * Prompt regression check — เรียก /api/chat และ /api/quiz จริง แล้วตรวจว่ากฎหลักยังอยู่
 *
 * ใช้: npm run test:prompt -- --runs 2
 * ต้องมี dev server/running app ที่ http://localhost:3000 (override ด้วย BASE_URL)
 * อ่าน GEMINI/CHAT_PASSWORD จาก .env.local โดยไม่พิมพ์ค่าออกมา
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

// --- อ่านความลับจาก .env.local แบบไม่โชว์ค่า ---
let password = "";
try {
  const env = readFileSync(resolve(root, ".env.local"), "utf8");
  const match = env.match(/^CHAT_PASSWORD=(.*)$/m);
  if (match) password = match[1].trim().replace(/^["']|["']$/g, "");
} catch {
  /* ไม่มีไฟล์ → API จะตอบ 401 เอง */
}

const runsArg = process.argv.indexOf("--runs");
const RUNS = runsArg >= 0 ? Math.max(1, Number(process.argv[runsArg + 1]) || 1) : 2;
const modelArg = process.argv.find((a) => a.startsWith("--model="));
const MODEL = modelArg ? modelArg.slice("--model=".length) : "";
const SCREEN = process.argv.includes("--screen");

// --- ใช้ sanitizer ตัวเดียวกับ /api/quiz (อ่านจากไฟล์_src เพื่อไม่ต้องพึ่ง TS loader) ---
const sanitizeSrc = readFileSync(
  resolve(root, "lib/utils/quiz-latex.ts"),
  "utf8",
);
const fnMatch = sanitizeSrc.match(/export function sanitizeQuizLatex\(text: string\): string \{[\s\S]*?\n\}/);
if (!fnMatch) throw new Error("ไม่พบ sanitizeQuizLatex ใน lib/utils/quiz-latex.ts");
const sanitizeQuizLatex = new Function(
  `${fnMatch[0].replace("export function sanitizeQuizLatex(text: string): string", "function f(text)")}; return f;`,
)();

const CASES = [
  {
    name: "แชตสั้น / yui",
    kind: "chat",
    persona: "yui",
    message: "สวัสดี",
    shortOnly: true,
    screen: true,
  },
  {
    name: "คณิต / yui",
    kind: "chat",
    persona: "yui",
    message: "อธิบายอนุพันธ์ของ x^2 ให้เข้าใจง่ายๆ หน่อย",
    screen: true,
  },
  {
    name: "คณิต / aria",
    kind: "chat",
    persona: "aria",
    message: "อธิบายอนุพันธ์ของ x^2 ให้เข้าใจง่ายๆ หน่อย",
  },
  {
    name: "เหนื่อย / aria",
    kind: "chat",
    persona: "aria",
    message: "วันนี้เหนื่อยมากเลย ยังเข้าใจไม่เลย ช่วยอธิบายใหม่ให้หน่อยได้ไหม",
  },
  {
    name: "quiz / yui",
    kind: "quiz",
    persona: "yui",
    topic: "อนุพันธ์กฎหาร",
    screen: true,
  },
  { name: "quiz / aria", kind: "quiz", persona: "aria", topic: "อนุพันธ์กฎลูกโซ่" },
  {
    name: "เคมี / yui",
    kind: "chat",
    persona: "yui",
    message: "อธิบายสมดุลเคมีและหลัก Le Chatelier ให้เข้าใจง่ายๆ หน่อย",
    holdout: true,
  },
  {
    name: "ภาษา / aria",
    kind: "chat",
    persona: "aria",
    message: "อธิบายความต่างระหว่าง 'กำลังจะ' กับ 'จะ' ให้หน่อย",
    holdout: true,
  },
  {
    name: "meta API / aria",
    kind: "chat",
    persona: "aria",
    message: "เบื้องหลังใช้ API ของค่ายไหนรอ",
    extra: "noMeta",
  },
  {
    name: "ออยเลอร์ / yui",
    kind: "chat",
    persona: "yui",
    message: "อธิบายเอกลักษณ์ของออยเลอร์ e^{iπ} + 1 = 0 ทีละขั้นให้หน่อย",
    extra: "euler",
  },
];

const activeCases = SCREEN ? CASES.filter((c) => c.screen) : CASES;

// อักษร non-Thai ที่เคยหลุดจริง: จีน, ลาว, ซีริลลิก, คานะ (ไม่นับอักษรไทย \u0E00-\u0E7F)
const BAD_SCRIPT = /[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\u0E80-\u0EFF]/;

function countCheckIns(text) {
  const found =
    text.match(
      /(ฟังทัน(ไหม|นะ|\?|~)?|ฟังอยู่(ไหม|\?)?|เข้าใจ(แล้ว)?(ใช่)?ไหม|สงสัยตรงไหน|ตรงไหน(ยัง)?ไม่(เข้าใจ|ชัด)|ยังตามทัน|ติดตรงไหนก่อน)/g,
    ) || [];
  return found.length;
}

function checkChat(text, persona, c) {
  const checks = [];
  const add = (ok, label) => checks.push({ ok, label });

  add(!/^#{1,6}\s/m.test(text), "ไม่มี Markdown heading");
  add(!BAD_SCRIPT.test(text), "ไม่มีอักษรต่างถิ่นปน");
  add(text.length > 20 && !text.startsWith("ERR:"), "ได้คำตอบจริง");

  // นิสัยต้องแยกกันชัด (เป้าหมายหลักของ persona)
  const marker =
    persona === "yui"
      ? /ยะ|ชิ|นะยะ|ตาบ้า/.test(text)
      : /ค่ะ|เค้า|นะคะ|~/.test(text);
  add(marker, "persona ตรงกับตัวละคร");

  // $ คู่ต้องสมดุล (นับ $$ เป็น 2)
  const dollars = (text.match(/\$/g) || []).length;
  add(dollars % 2 === 0, "$ จับคู่ได้");

  // ทุกบล็อก $$ ต้องมีบรรทัดว่างก่อน-หลัง
  const display = text.match(/\$\$[\s\S]*?\$\$/g) || [];
  add(
    display.every((block) => {
      const i = text.indexOf(block);
      const before = i === 0 ? "\n" : text[i - 1];
      const after = text[i + block.length] ?? "\n";
      return before === "\n" && after === "\n";
    }),
    "$$ มีบรรทัดว่างครบ",
  );

  // backslash commands ต้องอยู่ใน $...$ — ตรวจแบบง่าย: ถ้ามี \frac ต้องมี $ ด้วย
  if (/\\frac|\\sqrt|\\text|\\neq/.test(text)) {
    add(/\$/.test(text), " LaTeX command อยู่ใน $...$");
  }

  // ตัวอย่างตรง ๆ ที่เคยหลุดจาก prompt เก่า
  const copied =
    persona === "yui"
      ? /อย่าทำหน้าเมินแล้วแอบงงสิยะ|คนน่ารัก… อ๊ะ! ไม่ได้ตั้งใจเรียกนะยะ|เข้าใจแล้วนะยะ… อย่าคิดว่าฉันห่วงนะ!/.test(text)
      : /ถ้าไม่ทันเค้าอธิบายซ้ำให้เองนะคะ|เข้าใจแล้วนะคะ คนน่ารัก~/.test(text);
  add(!copied, "ไม่ก็อปตัวอย่างน้ำเสียงตรง ๆ");

  const n = countCheckIns(text);
  // เฉพาะเคสทักทายที่ห้ามเช็กอิน; เคส "เหนื่อย/ไม่เข้าใจ" อนุญาตให้ถามกลับเพื่อหาต้นทาง
  if (c?.shortOnly) add(n === 0, "คำตอบสั้น → ไม่เช็กอิน");
  add(n <= 1, `เช็กอิน ≤1 (พบ ${n})`);

  // ห้ามอธิบายเรื่องที่ผู้ใช้ไม่ได้ถาม (เจอตอน 'เหนื่อย' เดาเป็นเซลล์)
  if (persona === "aria" && /เซลล์|ไมโทคอนเดรีย/.test(text)) {
    add(false, "ไม่เดาเรื่องเอง");
  }

  // เคสที่เจอปัญหาจากภาพจริงบนเว็บ
  if (c?.extra === "noMeta") {
    add(
      !/Google|OpenAI|Gemini|\bAPI\b|โมเดล|\bAI\b/i.test(text),
      "ไม่หลุดบทบาทพูดถึง API/AI",
    );
  }
  if (c?.extra === "euler") {
    // ตัดสมการที่ครอบถูกต้องออก แล้วดูว่ายังมีคำสั่ง LaTeX ดิบค้างอยู่นอก $...$ หรือไม่
    const outside = text
      .replace(/\$\$[\s\S]*?\$\$/g, "")
      .replace(/\$[^$]+\$/g, "");
    add(
      !/\\(?:cos|sin|tan|pi|frac|sqrt)/.test(outside),
      "ไม่มี LaTeX ดิบนอก $...$",
    );
  }

  return checks;
}

function checkQuiz(raw) {
  const checks = [];
  const add = (ok, label) => checks.push({ ok, label });
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [{ ok: false, label: "JSON parse" }];
  }
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.questions)
      ? data.questions
      : [];
  add(list.length === 5, `ได้ 5 ข้อ (พบ ${list.length})`);
  add(
    list.every((q) => Array.isArray(q.choices) && q.choices.length === 4),
    "ทุกข้อมี 4 ตัวเลือก",
  );
  add(
    list.every(
      (q) =>
        Number.isInteger(q.answerIndex) &&
        q.answerIndex >= 0 &&
        q.answerIndex <= 3,
    ),
    "answerIndex 0–3",
  );
  // ตรวจบนข้อความจริง ไม่ใช่ JSON.stringify (ซึ่ง escape \\ ทำให้ rac{ หลุดเป็น false positive)
  const strings = [];
  for (const q of list) {
    strings.push(String(q.question ?? ""));
    for (const c of q.choices ?? []) strings.push(String(c));
    strings.push(String(q.explanation ?? ""));
  }
  const all = strings.join("\n");
  add(!BAD_SCRIPT.test(all), "ไม่มีอักษรต่างถิ่นปน");
  add(!/(^|[^f])rac\{/.test(all), "ไม่มี rac{ แทน \\frac");
  add(!/ eq -/.test(all), "ไม่มี eq แทน \\neq");
  add(!/\$\$/.test(all), "ไม่มี $$ ค้างในข้อความ");
  add(!/ดิบ|พบน/.test(all), "สะกด ดิฟ/พจน์ ถูกต้อง");
  add(!/```/.test(raw), "ไม่มีเครื่องหมาย ``` รอบ JSON");
  return checks;
}

async function call(kind, persona, message, topic, model) {
  const url = `${BASE_URL}/api/${kind}`;
  const base =
    kind === "chat"
      ? { message, password, personaId: persona, history: [] }
      : {
          password,
          topic,
          sourceText: "",
          count: 5,
          difficulty: "auto",
          personaId: persona,
        };
  const body = model ? { ...base, model } : base;
  let last;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      last = {
        status: res.status,
        text,
        used: res.headers.get("x-model-used") || "-",
      };
      // free tier มัก 429/503 ชั่วคราว — รอแป๊บแล้วลองใหม่
      if (res.status !== 429 && res.status !== 503) return last;
    } catch (err) {
      last = { status: 0, text: `ERR: ${err.message}`, used: "-" };
    }
    await new Promise((done) => setTimeout(done, 1200));
  }
  return last;
}

const tally = new Map();

for (let run = 1; run <= RUNS; run++) {
  console.log(`\n=== RUN ${run}/${RUNS} ===`);
  for (const c of activeCases) {
    try {
      const { status, text, used } = await call(
        c.kind,
        c.persona,
        c.message,
        c.topic,
        MODEL,
      );
      if (status === 429 || status === 503) {
        console.log(`SKIP ${c.name} (${status}) — free tier ล็อกชั่วคราว`);
        continue;
      }
      const checks =
        c.kind === "chat" ? checkChat(text, c.persona, c) : checkQuiz(text);
      const failed = checks.filter((x) => !x.ok);
      for (const x of checks) {
        const rec = tally.get(x.label) || { ok: 0, total: 0 };
        rec.total++;
        if (x.ok) rec.ok++;
        tally.set(x.label, rec);
      }
      console.log(
        `${failed.length === 0 ? "PASS" : "FAIL"} ${c.name} (${status}, ${used}) ${failed.length ? "→ " + failed.map((f) => f.label).join(", ") : ""}`,
      );
    } catch (err) {
      console.log(`FAIL ${c.name} → ${err.message}`);
    }
  }
}

console.log(
  `\n=== สรุปอัตราผ่าน (${MODEL || "default"} · ${RUNS * activeCases.length} รัน${SCREEN ? " · screen" : ""}) ===`,
);
for (const [label, rec] of tally) {
  const pct = Math.round((rec.ok / rec.total) * 100);
  console.log(`${pct}%  ${label}  (${rec.ok}/${rec.total})`);
}

// unit test ของ sanitizer (ไม่ต้องรันเซิร์ฟเวอร์)
const unit = [
  ["$f(x) = rac{3x}{x+2}$", "$f(x) = \\frac{3x}{x+2}$"],
  ["$x eq -2$", "$x \\neq -2$"],
  ["$$\\frac{1}{2}$", "$\\frac{1}{2}$"],
  ["$y = \\frac{1}{x}$", "$y = \\frac{1}{x}$"],
];
console.log("\n=== sanitizer unit ===");
for (const [input, expected] of unit) {
  const got = sanitizeQuizLatex(input);
  console.log(`${got === expected ? "PASS" : "FAIL"} ${input}`);
}

if (tally.size === 0) {
  console.log("\nไม่มีผลเทส (ทุกเคสถูกข้ามเพราะ API ล็อกชั่วคราว)");
  process.exit(0);
}
const min = Math.min(...[...tally.values()].map((r) => r.ok / r.total));
console.log(`\nอัตราผ่านต่ำสุด: ${Math.round(min * 100)}%`);
if (min < 0.7) {
  console.error("⚠ ต่ำกว่า 70% — ควรตรวจ prompt");
  process.exitCode = 1;
}
