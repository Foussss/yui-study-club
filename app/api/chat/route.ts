import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { isAllowedModel, MODELS } from "@/lib/ai/models";
import { getPersona } from "@/lib/personas";

// กันแพลตฟอร์มตัด streaming กลางทาง (Vercel ใช้ค่านี้ตั้ง execution limit)
export const maxDuration = 60;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

type ChatTurn = {
  role: "user" | "model";
  parts: { text: string }[];
};

/**
 * Gemini ต้องการ history ที่สลับ user/model และเริ่มด้วย user
 * ถ้าผู้ใช้ถามซ้ำหลังเกิด error จะมี user สองอันติดกัน — ต้องรวมให้ก่อน
 */
function normalizeHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];

  const turns: ChatTurn[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as { role?: unknown; parts?: unknown };
    if (candidate.role !== "user" && candidate.role !== "model") continue;

    const parts = Array.isArray(candidate.parts) ? candidate.parts : [];
    const text = parts
      .map((part) =>
        part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string"
          ? ((part as { text: string }).text)
          : "",
      )
      .join("\n")
      .trim();

    if (!text) continue;

    const last = turns[turns.length - 1];
    if (last && last.role === candidate.role) {
      last.parts[0].text = `${last.parts[0].text}\n\n${text}`;
    } else {
      turns.push({ role: candidate.role, parts: [{ text }] });
    }
  }

  while (turns.length > 0 && turns[0].role !== "user") turns.shift();

  return turns;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: unknown;
      history?: unknown;
      password?: unknown;
      checkOnly?: unknown;
      personaId?: unknown;
      model?: unknown;
    };

    const correctPassword = process.env.CHAT_PASSWORD;
    if (!correctPassword || body.password !== correctPassword) {
      return NextResponse.json(
        { error: "รหัสผ่านผิดยะ! อย่าแอบเข้ามาสุ่มสี่สุ่มห้าสิ!" },
        { status: 401 },
      );
    }

    if (body.checkOnly) {
      return NextResponse.json({ authorized: true });
    }

    if (typeof body.message !== "string" || !body.message.trim()) {
      return NextResponse.json(
        { error: "พิมพ์อะไรมาสักหน่อยสิยะ!" },
        { status: 400 },
      );
    }

    const history = normalizeHistory(body.history);
    const persona = getPersona(
      typeof body.personaId === "string" ? body.personaId : undefined,
    );

    // กฎเช็กอิน/คำใสใจอยู่ใน persona.chatPrompt แล้ว — ไม่ยัดคำสำเร็จรูปลงไป
    // (ผลเทสจริงพบว่าการยัด string ทำให้โมเดลคัดลอกคำนั้นตรง ๆ และตกตำแหน่งที่ไม่เป็นธรรมชาติ)
    const systemInstruction = persona.chatPrompt;

    let lastError: unknown = null;
    const candidates = isAllowedModel(body.model) ? [body.model] : MODELS;

    for (const modelName of candidates) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction,
          generationConfig: { temperature: 0.7 },
        });

        const chat = model.startChat({ history });
        const result = await chat.sendMessageStream(body.message);

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const chunk of result.stream) {
                const text = chunk.text();
                if (text) controller.enqueue(encoder.encode(text));
              }
              controller.close();
            } catch (streamError) {
              controller.error(streamError);
            }
          },
        });

        if (process.env.NODE_ENV !== "production") {
          console.log(`[chat] ใช้โมเดล ${modelName}`);
        }
        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store, no-transform",
            "X-Accel-Buffering": "no",
            "X-Model-Used": modelName,
          },
        });
      } catch (err: unknown) {
        lastError = err;
        const errorObj = err as { status?: number; message?: string };
        console.warn(
          `โมเดล ${modelName} ไม่พร้อมใช้งาน (${errorObj?.status}) กำลังสลับตัวสำรอง...`,
        );
        if (errorObj?.message?.includes("API_KEY_INVALID")) throw err;
      }
    }

    console.error("ทุกโมเดลไม่พร้อมใช้งาน:", lastError);
    return NextResponse.json(
      {
        error:
          "ชิ! ตอนนี้คนแย่งใช้เซิร์ฟเวอร์เยอะทุกตัวเลย รอแป๊บหนึ่งแล้วทักมาใหม่นะยะ!",
      },
      { status: 503 },
    );
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "ชิ! ระบบรวนนิดหน่อย ลองส่งมาใหม่สิยะ!" },
      { status: 500 },
    );
  }
}
