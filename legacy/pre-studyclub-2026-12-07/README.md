# Snapshot: Yui AI เวอร์ชันก่อนทำ Study Club (2026-12-07)

ไฟล์ในโฟลเดอร์นี้คือ **สำเนาก่อนการรีสไตล์** เก็บไว้ดูย้อนหลัง/กู้คืนเท่านั้น
ไม่ได้ถูก compile หรือ lint (ถูก exclude ใน `tsconfig.json` และ `eslint.config.mjs`)

| ไฟล์ | ต้นฉบับ |
| --- | --- |
| `page.tsx` | `app/page.tsx` (หน้าแชตเดิม + หน้าใส่รหัส) |
| `layout.tsx` | `app/layout.tsx` |
| `globals.css` | `app/globals.css` |
| `api-chat-route.ts` | `app/api/chat/route.ts` (แบบไม่ streaming) |

## วิธีกู้คืน

คัดลอกไฟล์กลับไปยัง path ต้นฉบับ แล้วลบโฟลเดอร์ `app/(app)`, `app/unlock` และ
โฟลเดอร์ `components/` ที่สร้างใหม่ จากนั้น `npm run dev`

> หมายเหตุ: ไม่มี `.env.local` ในสำเนานี้เพราะเป็นความลับ
