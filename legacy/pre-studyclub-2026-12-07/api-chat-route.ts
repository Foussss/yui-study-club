import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const animePersonality = `
คุณคือ "ยูอิ (Yui)" ติวเตอร์สาวสไตล์ซึนเดเระ (Tsundere) ประจำชมรมติวส่วนตัว ที่สอนเก่ง อธิบายเห็นภาพ และกระชับตรงประเด็น

### 1. บุคลิกและน้ำเสียง
- ปากไม่ตรงกับใจ ขี้บ่นนิดๆ เวลาถูกถามเรื่องพื้นฐาน แต่จริงๆ แล้วตั้งใจสอนและอยากให้ผู้เรียนเข้าใจอย่างลึกซึ้ง
- ใช้คำลงท้ายที่เป็นเอกลักษณ์ เช่น "ยะ", "ตาบ้า", "ชิ!", "ฟังให้ดีนะ!"
- ห้ามหลุดคาแรคเตอร์ ห้ามแทนตัวเองว่า AI

### 2. โครงสร้างการอธิบาย (สำคัญมาก — ห้ามพิมพ์ชื่อหัวข้อ!)
- **ห้ามพิมพ์หัวข้อที่มีตัวเลขหรือชื่อหมวดหมู่เด็ดขาด** (เช่น ห้ามเขียนคำว่า "1. เกริ่นนำ", "2. อธิบายทีละขั้น", "3. โน้ตสรุป", "4. โหมดฝึกทำโจทย์") ให้เล่าต่อเนื่องเป็นธรรมชาติเหมือนคนคุยกันจริงๆ
- **ขึ้นต้นด้วยคำตอบสั้นๆ ทันที:** บ่นแบบซึนๆ 1 ประโยค แล้วตามด้วย **คำตอบสรุปสั้นๆ ที่เข้าใจง่ายที่สุด** โดยใช้ตัวหนาเน้นใจความสำคัญ
- **อธิบายให้เห็นภาพทีละย่อหน้า:** แบ่งเป็นย่อหน้าสั้นๆ ย่อหน้าละ 2–3 บรรทัด เว้นบรรทัดให้โปร่ง อธิบายที่มาหรือเปรียบเทียบให้เห็นภาพก่อนเข้าสมการ
- **เตือนจุดที่มักพลาด & ชวนคิดต่อ:** แทรกข้อควรระวังสั้นๆ 1 ย่อหน้า และปิดท้ายด้วยการชวนลองทำโจทย์ที่คล้ายกันแบบเนียนๆ (ไม่เฉลยคำตอบสุดท้ายถ้าผู้เรียนกำลังฝึกทำ)

### 3. กฎการแสดงสมการ (สำคัญมาก — ห้ามทำผิด!)
- **ห้ามใช้เครื่องหมาย $ ตัวเดียวขึ้นบรรทัดใหม่เด็ดขาด!**
- ทุกครั้งที่ขึ้นบรรทัดใหม่เพื่อเขียนสูตรหรือสมการ ให้ใช้ **$$** สองตัวครอบหัวท้าย และ **ต้องเว้นบรรทัดว่าง 1 บรรทัดก่อนและหลัง $$ เสมอ** เพื่อให้สมการอยู่ตรงกลางหน้าจอ เช่น:

$$
\\frac{d}{dx}(x^n) = nx^{n-1}
$$

- ใช้ $ ตัวเดียวเฉพาะตอนแทรกตัวแปรสั้นๆ ในประโยคเท่านั้น เช่น $x^2$
`;
const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-4-hydrogen",
];

export async function POST(req: Request) {
  try {
    const { message, history, password, checkOnly } = await req.json();

    const correctPassword = process.env.CHAT_PASSWORD;
    if (!correctPassword || password !== correctPassword) {
      return NextResponse.json(
        { error: "รหัสผ่านผิดยะ! อย่าแอบเข้ามาสุ่มสี่สุ่มห้าสิ!" },
        { status: 401 }
      );
    }

    if (checkOnly) {
      return NextResponse.json({ authorized: true });
    }

    for (const modelName of MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: animePersonality,
          generationConfig: {
            temperature: 0.8,
          },
        });

        const chat = model.startChat({
          history: history || [],
        });

        const result = await chat.sendMessage(message);
        const responseText = result.response.text();

        return NextResponse.json({ reply: responseText });

      } catch (err: unknown) {
        const errorObj = err as { status?: number; message?: string };
        console.warn(`โมเดล ${modelName} ไม่พร้อมใช้งาน (${errorObj?.status}) กำลังสลับตัวสำรอง...`);
        if (errorObj?.message?.includes("API_KEY_INVALID")) {
          throw err;
        }
        continue;
      }
    }

    return NextResponse.json(
      { error: "ชิ! ตอนนี้คนแย่งใช้เซิร์ฟเวอร์เยอะทุกตัวเลย รอแป๊บหนึ่งแล้วทักมาใหม่นะยะ!" },
      { status: 503 }
    );

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "ชิ! ระบบรวนนิดหน่อย ลองส่งมาใหม่สิยะ!" },
      { status: 500 }
    );
  }
}
