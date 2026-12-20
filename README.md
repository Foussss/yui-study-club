# Yui Study Club

เว็บติวเตอร์ส่วนตัวในธีม "Yui Study Club" — ยูอิ ติวเตอร์สาวสไตล์ซึนเดเระ ที่อธิบายทีละขั้น รองรับสมการคณิตศาสตร์ (MathJax + STIX Two Math) และเก็บประวัติการเรียนไว้ในเครื่องผู้ใช้

## ฟีเจอร์

- แชตกับยูอิแบบ streaming (หยุดกลางคัน / ลองใหม่ / ตอบใหม่ได้)
- Markdown + สมการ MathJax (ฟอนต์ STIX Two แบบ native)
- ประวัติแชตเก็บใน `localStorage` (ค้นหา / ปักหมุด / เปลี่ยนชื่อ / ลบ)
- หน้าสถิติการใช้งาน `/history` (จำนวนแชต/คำถาม, streak, heatmap 12 สัปดาห์, export JSON)
- Quiz: สร้างข้อสอบปรนัยจากหัวข้อหรือจากคำตอบของยูอิ
- หน้า `/unlock` สำหรับใส่รหัสผ่านก่อนเข้าใช้งาน

> ประวัติการเรียนถูกเก็บในเบราว์เซอร์ของผู้ใช้เท่านั้น (ยังไม่มีฐานข้อมูลกลาง) — คนละเครื่อง/คนละเบราว์เซอร์จะไม่แชร์กัน

## สิ่งที่ต้องมี

- Node.js 20+
- `GEMINI_API_KEY` — API key ของ Google Gemini
- `CHAT_PASSWORD` — รหัสผ่านสำหรับเข้าใช้งาน

## รันในเครื่อง

สร้างไฟล์ `.env.local` ที่ root ของโปรเจกต์:

```bash
GEMINI_API_KEY=your_key_here
CHAT_PASSWORD=your_password_here
```

แล้วรัน:

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 (จะถูกพาไปหน้า `/unlock` ให้ใส่รหัสผ่าน)

> บน Windows ถ้า `npm` ถูกบล็อกด้วย PowerShell script policy ให้ใช้ `npm.cmd run dev`

## Deploy บน Vercel

1. push โปรเจกต์ขึ้น GitHub (แนะนำ) หรือใช้ Vercel CLI
2. Import โปรเจกต์ใน Vercel
3. ไปที่ **Project → Settings → Environment Variables** แล้วเพิ่ม:
   - `GEMINI_API_KEY`
   - `CHAT_PASSWORD`
   (เลือกให้ครบ Production / Preview ตามต้องการ)
4. Deploy — ถ้าเพิ่ม/แก้ env ภายหลังต้อง **Redeploy** ใหม่

หมายเหตุ:
- `.env.local` ถูก ignore อยู่แล้ว (`.gitignore` มี `.env*`) และมี `.vercelignore` กันไม่ให้อัปโฟลเดอร์ `legacy/` ขึ้นไป
- ไม่ต้องตั้ง runtime ให้ API routes (โปรเจกต์เปิด `cacheComponents` อยู่)

## โครงสร้างหลัก

```
app/
  (app)/            หน้าแชต + history (มี AppShell ครอบ)
  unlock/           หน้ารหัสผ่าน
  api/chat/         API แชตแบบ streaming
  api/quiz/         API สร้างข้อสอบ
components/
  chat/             ChatView, Composer, Markdown, EmptyState
  history/          Heatmap, StatCard
  quiz/             QuizDialog
  shell/            AppShell, Sidebar
  ui/               ConfirmDialog
lib/
  store/sessions.ts state + localStorage
  types.ts          type กลาง
  utils/            date, cn
  auth.ts           ตรวจ/เก็บรหัสผ่าน (sessionStorage)
legacy/             ไฟล์เวอร์ชันก่อนรีดีไซน์ (ไม่ถูก build)
```

## หมายเหตุ

- รายชื่อโมเดล Gemini อยู่ใน `app/api/chat/route.ts` และ `app/api/quiz/route.ts` — แก้เป็นรุ่นที่ต้องการได้
- MathJax v4 + ฟอนต์ STIX Two ถูก self-host ไว้ที่ `public/mathjax/` (ไม่พึ่ง CDN ตอน runtime) — ถ้าอัปเดตเวอร์ชันต้อง copy ไฟล์จาก `node_modules/mathjax` และ `node_modules/@mathjax/mathjax-stix2-font` ใหม่
- ไฟล์เวอร์ชันเก่าอยู่ที่ `legacy/pre-studyclub-2026-12-07/` (ดู README ในโฟลเดอร์นั้น)
