# Yui Study Club

เว็บติวเตอร์ส่วนตัวในธีม "Yui Study Club" — มี 2 ตัวละครให้เลือกคือ **ยูอิ (ซึนเดเระ)** และ **อาเรีย (ยันเดเระ)** อธิบายทีละขั้น ใส่ใจระหว่างทาง (เช็กความเข้าใจเป็นครั้งคราว) รองรับสมการคณิตศาสตร์ (MathJax v4 + STIX Two Math แบบ self-host) สร้าง Quiz ได้ และเก็บประวัติการเรียนไว้ในเบราว์เซอร์ของผู้ใช้

> โปรเจกต์ออกแบบมาสำหรับ **ใช้งานคนเดียว / ส่วนตัว** เป็นหลัก: ไม่มีฐานข้อมูลกลางหรือระบบผู้ใช้หลายคน ประวัติเก็บใน `localStorage` ของแต่ละเบราว์เซอร์ (คนละเครื่อง/คนละเบราว์เซอร์ไม่แชร์กัน)

## ฟีเจอร์หลัก

- **แชตแบบ streaming** — หยุดกลางคัน / ลองใหม่ / ตอบใหม่ / คัดลอกข้อความ
- **2 Persona** — สลับได้จากหัวข้อแชต; แชตปัจจุบันยังว่างจะเปลี่ยนคนของแชตนั้นเลย ถ้ามีข้อความแล้วจะเปิดแชตใหม่ให้ทันที (`selectPersona`)
- **เช็กอินระหว่างทาง** — ถามสั้น ๆ ว่าใจความเข้าใจหรือไม่ ≤1 ครั้งต่อคำตอบที่ยาว, ข้ามในคำตอบสั้น, มีความใส่ใจก่อนเมื่อผู้ใช้บอกเหนื่อย/ท้อ, ห้ามเดาเรื่องเองเมื่อผู้ใช้ไม่บอกหัวข้อ
- **แนบไฟล์ PDF** — สกัดข้อความฝั่งเซิร์ฟเวอร์ (`unpdf`): ≤4MB, ≤80 หน้า, ≤8,000 ตัวอักษร, ≤3 ไฟล์ต่อข้อความ (PDF สแกนรูปยังไม่รองรับ OCR)
- **Markdown + MathJax** — `$...$` inline, `$$...$$` display (มีบรรทัดว่างครบ); ฟอนต์ STIX Two อยู่ใน `public/mathjax/` ไม่พึ่ง CDN
- **Quiz** — สร้างข้อสอบปรนัย 4 ตัวเลือก 5 ข้อ จากหัวข้อ หรือจากคำตอบของติวเตอร์ (1 คำตอบต่อ 1 ชุด) ทำซ้ำชุดเดิม / ออกชุดใหม่ / ย้อนดูเฉลย
- **ประวัติการใช้งาน `/history`** — จำนวนแชต/คำถาม, streak, heatmap 12 สัปดาห์, รายการ Quiz ล่าสุด, **export JSON** (ยังไม่มี import)
- **หน้า `/unlock`** — ใส่รหัสผ่านก่อนเข้าใช้; รหัสเก็บใน `sessionStorage` (ปิดแท็บ = ล็อกเอง)

## สิ่งที่ต้องมี

- Node.js 20+
- `GEMINI_API_KEY` — API key ของ Google Gemini
- `CHAT_PASSWORD` — รหัสผ่านสำหรับเข้าใช้งาน

## รันในเครื่อง

สร้าง `.env.local` ที่ root ของโปรเจกต์ (ถูก ignore อยู่แล้ว):

```bash
GEMINI_API_KEY=your_key_here
CHAT_PASSWORD=your_password_here
```

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 (จะไป `/unlock` ก่อน)

> บน Windows ถ้า `npm` ถูกบล็อกด้วย PowerShell script policy ให้ใช้ `npm.cmd run ...`

## สคริปต์ที่มี

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm run dev` / `build` / `start` | Next.js 16.5 (Turbopack, `cacheComponents`, `partialPrefetching`) |
| `npm run lint` | ESLint |
| `npm run test:prompt -- --runs 4` | รีเกรสเทส prompt จริง 10 เคส (แชต/เคมี/ภาษา/ออยเลอร์/meta/Quiz 2 persona) × 4 รัน รายงานอัตราผ่านรายกฎ + unit test ของ sanitizer; รองรับ `--screen` (3 เคสเบา ๆ) และ `--model=<ชื่อ>` |
| `npm run models:list` | สำรวจโมเดล Gemini ที่ key นี้ใช้ `generateContent` ได้ (พิมพ์เฉพาะชื่อ ไม่โชว์ key) |

`test:prompt` ต้องมีแอปรันอยู่ที่ `http://localhost:3000` (override ด้วย `BASE_URL`) และอ่าน `CHAT_PASSWORD` จาก `.env.local` โดยไม่พิมพ์ค่า; รีทราย 429/503 อัตโนมัติ

## Deploy บน Vercel

1. Push ขึ้น GitHub (`origin/main`)
2. Import repo ใน Vercel — **Root Directory ไม่ต้องตั้ง** (repo root คือโฟลเดอร์ `my-chatbot` นี้)
3. **Settings → Environment Variables** เพิ่ม `GEMINI_API_KEY` และ `CHAT_PASSWORD` ให้ครบ **Production + Preview**
4. Deploy — ถ้าเพิ่ม/แก้ env ภายหลังต้อง **Redeploy**

หมายเหตุ:
- `.gitignore` และ `.vercelignore` กัน `.env*`, `.next/`, `node_modules/`, `legacy/` แล้ว
- ไม่ต้องตั้ง runtime ให้ API routes
- ทั้ง `/api/chat` และ `/api/quiz` ตั้ง `export const maxDuration = 60;` เพื่อกันฟังก์ชันตัดกลางทาง (แพลตฟอร์มอาจปรับตาม plan)

## หลักการออกแบบ Prompt (สำคัญตอนดูแลต่อ)

- **แหล่งเดียว**: `lib/personas.ts` — `chatPrompt`, `quizRole`, `quizVoice`, `praise` ของแต่ละคน; ใช้ทั้งฝั่ง client/server
- **กฎแชต** ประกอบด้วย `SUBJECT_STRUCTURE` (โครงตามวิชา + ห้ามหลุดบทบาทพูดถึง API/AI + ห้ามอักษรจีน/ญี่ปุ่น/เกาหลี), `CHECK_IN_RULES`, `MATH_RULES` (กฎ `$`/`$$`, ห้าม `\(...\)`, ห้าม LaTeX ดิบนอก `$...$`), และ `### ตัวอย่างน้ำเสียง` (หมวดละ 1 ตัวอย่าง ห้ามคัดลอกตรง ๆ)
- **ไม่ยัดคำใสใจลง system prompt แบบบังคับ** — ผลเทสจริงพบว่าโมเดลคัดลอกคำนั้นตรง ๆ และตกตำแหน่งไม่เป็นธรรมชาติ จึงเปลี่ยนเป็นตัวอย่าง + ให้แต่งเอง
- **temperature 0.7** ทั้งแชตและ Quiz (0.8 เคยทำให้เช็กอินซ้ำเกิน 1 บางครั้ง)
- **Quiz system** อยู่ใน `buildQuizSystem()` ของ `app/api/quiz/route.ts` + `quizVoice` ของแต่ละคน; บังคับ `responseMimeType: "application/json"` และตรวจ schema ใน `parseQuestions()`

## โมเดลและ post-process

- **ลำดับโมเดลสำรอง** อยู่ที่ `lib/ai/models.ts` — แก้ที่ไฟล์เดียวใช้ร่วมทั้ง `/api/chat` และ `/api/quiz`:
  `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.6-flash` → `gemini-4-hydrogen`
  (กับ free key ปัจจุบัน 3 ตัวแรกใช้งานได้; `gemini-4-hydrogen` ตอบไม่ได้ → อยู่ท้าย chain)
- **model override**: ทั้ง 2 API รับฟิลด์ `model` ใน JSON body แบบ allowlist (เฉพาะชื่อใน `MODELS`) ใช้สำหรับ benchmark; ตอบ header `X-Model-Used` บอกโมเดลที่สำเร็จ + log เฉพาะตอน dev
- **ซ่อมข้อความฝั่งเซิร์ฟเวอร์ (Quiz)**: `lib/utils/quiz-latex.ts` (`sanitizeQuizLatex`) แก้ `rac{`/`frac{`/`eq` ที่ backslash หาย; `cleanQuizText()` ใน `/api/quiz` ใช้ `deFormalize()` (แก้คำทางการ + "ดิบ/พบน") แล้ว `normalizeChemicalFormulas()` แล้วบีบ `$` ติดกันให้เหลือตัวเดียว
- **ซ่อมข้อความฝั่ง client (แชต + Quiz)**: `lib/utils/formula.ts` (`normalizeChemicalFormulas`) ห่อคำสั่ง LaTeX ที่หลุดนอก `$...$` (รวม `\cos`, `\sin`, `\pi` ฯลฯ), แปลง `\(...\)` → `$...$`, จัดสูตรเคมีให้เป็นตัวห้อย

## โครงสร้างหลัก

```
app/
  (app)/            หน้าแชต + /history (มี AppShell ครอบ)
  unlock/           หน้ารหัสผ่าน
  api/chat/         API แชต streaming (normalizeHistory, fallback โมเดล)
  api/quiz/         API สร้างข้อสอบ (buildQuizSystem, parseQuestions, cleanQuizText)
  api/extract/      API สกัดข้อความ PDF (unpdf)
components/
  chat/             ChatView, Composer, Markdown, EmptyState
  quiz/             InlineQuiz, QuizRecap, QuizReviewDialog
  history/          Heatmap, StatCard
  shell/            AppShell, Sidebar, shell-context
  math/             mathjax-provider (MathJax v4 config)
  ui/               YuiAvatar, ThemeToggle, ConfirmDialog
lib/
  personas.ts       ศูนย์กลางตัวละคร + กฎ prompt
  ai/models.ts      ลำดับโมเดล + isAllowedModel
  store/sessions.ts state + localStorage (useSyncExternalStore)
  types.ts          type กลาง
  auth.ts           ตรวจ/เก็บรหัสผ่าน (sessionStorage)
  theme.ts          dark/light + script กันภาพกระพริบ
  utils/            date, cn, formula, quiz-latex
scripts/
  prompt-eval.mjs   รีเกรสเทส prompt
  list-models.mjs   สำรวจโมเดล
public/mathjax/     MathJax v4 + STIX Two แบบ self-host
legacy/             ไฟล์เวอร์ชันก่อนรีดีไซน์ (ไม่ถูก build)
```

## ข้อจำกัดที่ควรรู้ตอนส่งต่อ

- **ประวัติไม่ sync ข้ามเครื่อง** และมี **export JSON แต่ยังไม่มี import** → แนะนำกด export เก็บสำรองก่อนล้างข้อมูลเบราว์เซอร์
- รหัสผ่านเป็นรหัสกลางเดียว (`CHAT_PASSWORD`) ไม่มีระบบผู้ใช้หลายคน; รหัสอยู่ใน `sessionStorage` (ปิดแท็บต้องใส่ใหม่)
- ยังไม่มี persistent memory ข้ามแชต: API ส่ง `history.slice(-10)` เท่านั้น
- ยังไม่มี TTS (ไอเดียที่คุยไว้: ใช้ Web Speech API ฝั่งเบราว์เซอร์ ไม่ต้องเพิ่มค่าใช้จ่าย)
- บน Windows + OneDrive ถ้า `next build` เจอ `EPERM unlink .next/static/...` มักเกิดจาก OneDrive reparse-point placeholder → ลบโฟลเดอร์ที่ค้างนั้นออกแล้ว build ใหม่
- ไฟล์เวอร์ชันเก่าอยู่ที่ `legacy/pre-studyclub-2026-12-07/`
