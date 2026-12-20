import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { isAllowedModel, MODELS } from "@/lib/ai/models";
import { getPersona, type Persona } from "@/lib/personas";
import { normalizeChemicalFormulas } from "@/lib/utils/formula";
import { sanitizeQuizLatex } from "@/lib/utils/quiz-latex";
import type { QuizQuestion } from "@/lib/types";

// ออกข้อสอบใช้ได้ถึง 150s ในโค้ด — ขอเวลาให้ฟังก์ชันไม่ถูกตัดก่อนโมเดลตอบ
export const maxDuration = 60;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

function buildQuizSystem(persona: Persona): string {
  return `
คุณคือ "${persona.name}" ${persona.quizRole}
หน้าที่ของคุณคือสร้างข้อสอบปรนัย 4 ตัวเลือก ภาษาไทย จากหัวข้อหรือเนื้อหาที่ได้รับ

กติกา (สำคัญมาก):
- ตอบเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON
- ต้องอยู่ในรูปแบบนี้เป๊ะ ๆ:
{"questions":[{"question":"คำถามแบบเป็นกันเองของ${persona.name}","choices":["ตัวเลือก 1","ตัวเลือก 2","ตัวเลือก 3","ตัวเลือก 4"],"answerIndex":0,"explanation":"อธิบายสั้น ๆ ว่าทำไมข้อนี้ถูก ด้วยเสียงของ${persona.name}"}]}
- choices ต้องมี 4 ข้อเสมอ และมีข้อถูกเพียงข้อเดียว
- choices ให้เขียนสั้นและเข้าใจง่าย ไม่ต้องใส่บุคลิกตัวละครลงในตัวเลือก
- ใช้ภาษาไทยที่ถูกต้องและอ่านรู้เรื่องทุกประโยค ห้ามเรียงคำมั่ว ตัดประโยคไม่จบ หรือต่อสูตรกับคำอธิบายโดยไม่มีวรรค ตัวเลือกแต่ละข้อต้องเป็นข้อความสมบูรณ์ที่อ่านเข้าใจได้ด้วยตัวเอง
- ในตัวเลือก ถ้าเลขชี้กำลังเป็นเศษส่วนให้เขียนแบบ x^(1/3) แทนเศษส่วนซ้อนในเลขยกกำลัง และถ้าใช้รากที่ n ให้เขียน \\sqrt[n]{...} ให้ชัด ห้ามทำให้อ่านเป็นความหมายอื่น
- answerIndex เป็นตัวเลข 0-3 ชี้ไปที่คำตอบที่ถูก
${persona.quizVoice}
- ห้ามใช้คำว่า "อ้างอิง" หรืออ้างแบบทางการ เช่น "จากเนื้อหาข้างต้น" ให้พูดธรรมชาติ เช่น "จากที่เพิ่งอธิบายไปเมื่อกี้" หรือถามตรง ๆ แทน
- ใช้ภาษาไทยทั้งหมด (ศัพท์เทคนิคคงภาษาอังกฤษได้)
- ถ้าได้รับเนื้อหามา ให้ออกข้อสอบจากเนื้อหานั้นเป็นหลัก
- สมการและนิพจน์คณิตศาสตร์ทุกชนิดต้องเขียนอยู่ภายในเครื่องหมาย $...$ แบบ LaTeX เสมอ เช่น $x^2$, $f'(x) = 2x+1$ (เศษส่วน ราก และสัญลักษณ์อื่นให้ใช้คำสั่ง LaTeX ตามปกติภายใน $...$) ห้ามเขียนสมการเป็นข้อความธรรมดาเด็ดขาด
- ห้ามพิมพ์คำสั่ง LaTeX ที่มี backslash (\\) ไว้นอก $...$ เด็ดขาด รวมถึง \frac, \text, \mathrm, \times, \cdot, \Delta, \sqrt — ถ้าใช้ต้องอยู่ใน $...$ เสมอ
- ใช้ภาษาไทยถูกต้องเท่านั้น ห้ามเขียน "ดิบ" แทน "ดิฟ/หาอนุพันธ์" และต้องเขียน "พจน์" ไม่ใช่ "พบน" ห้ามใช้อักษรของภาษาอื่นปนแม้จะอ่านคล้ายภาษาไทย (คำว่า "เลข" ต้องเขียนด้วยอักษรไทยล้วน)
- สมการต้องมี backslash ครบ เช่น \\frac, \\neq, \\sqrt และใช้ $ ตัวเดียวครอบหัวท้ายในตัวเลือก ห้ามใช้ $$ ในตัวเลือก
`;
}

const DIFFICULTY_LABEL: Record<string, string> = {
  auto: "ให้ประเมินจากเนื้อหาเอง: เริ่มจากพื้นฐานของเรื่องนั้น แล้วค่อย ๆ ขยับความยากขึ้นตามความเหมาะสมและความลึกของเนื้อหา",
  easy: "ง่าย (พื้นฐาน)",
  normal: "ปานกลาง",
  hard: "ยาก (ต้องคิดหลายขั้น)",
};

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** กันคำทางการหลุดมาในโจทย์/เฉลย: เปลี่ยนวลีอ้างอิงแบบแข็ง ๆ ให้เป็นสำเนียงพูดธรรมชาติ */
function deFormalize(text: string): string {
  return text
    .replace(/เนื้อหาอ้างอิง/g, "เนื้อหาที่อธิบายไป")
    .replace(/จากเนื้อหาข้างต้น/g, "จากที่อธิบายไปเมื่อกี้")
    .replace(/ตามที่กล่าวไว้ข้างต้น/g, "แบบที่เพิ่งอธิบายไป")
    .replace(/\s*อ้างอิง\s*/g, " ")
    // โมเดลบางครั้งสะกด "ดิฟ/พจน์" เป็น "ดิบ/พบน" แม้มีกฎใน prompt → ซ่อมฝั่งเซิร์ฟเวอร์
    .replace(/ดิบ/g, "ดิฟ")
    .replace(/พบน/g, "พจน์")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * ทำความสะอาดข้อความ_field เดียวกันทั้งคำถาม/ตัวเลือก/เฉลย
 * normalizeChemicalFormulas บางครั้งสร้าง $$ ขึ้นมาใหม่จากสมการที่จับคู่ผิด — ต้องเก็บรอบสุดท้าย
 */
function cleanQuizText(raw: string): string {
  const cleaned = normalizeChemicalFormulas(
    deFormalize(sanitizeQuizLatex(raw.trim())),
  );
  // โมเดลบางครั้งส่ง $ ติดกัน 3–4 ตัว → แทนที่ทั้งกลุ่มด้วย $ เดียว (replace $$ ทีละคู่จะเหลือ $$ อยู่ดี)
  return cleaned.replace(/\$+/g, "$");
}

/** ดึง JSON ออกจากคำตอบ แล้วตรวจว่าข้อสอบครบถ้วนก่อนส่งให้ client */
function parseQuestions(raw: string, count: number): QuizQuestion[] {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return [];

  let data: unknown;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    return [];
  }

  const list = Array.isArray(data)
    ? data
    : (data as { questions?: unknown } | null)?.questions;

  if (!Array.isArray(list)) return [];

  const questions: QuizQuestion[] = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as {
      question?: unknown;
      choices?: unknown;
      answerIndex?: unknown;
      explanation?: unknown;
    };

    const question = cleanQuizText(
      typeof candidate.question === "string" ? candidate.question : "",
    );
    const choices = Array.isArray(candidate.choices)
      ? candidate.choices
          .filter((choice): choice is string => typeof choice === "string")
          .map((choice) => cleanQuizText(choice))
          .filter(Boolean)
      : [];
    const answerIndex =
      typeof candidate.answerIndex === "number"
        ? Math.trunc(candidate.answerIndex)
        : -1;

    if (!question || choices.length !== 4) continue;
    if (answerIndex < 0 || answerIndex > 3) continue;

    const explanation = cleanQuizText(
      typeof candidate.explanation === "string" ? candidate.explanation : "",
    );

    questions.push({
      id: uid(),
      question,
      choices,
      answerIndex,
      ...(explanation ? { explanation } : {}),
    });
  }

  return questions.slice(0, count);
}

function buildPrompt(
  topic: string,
  sourceText: string,
  count: number,
  difficulty: string,
): string {
  const lines = [
    `สร้างข้อสอบปรนัย 4 ตัวเลือก จำนวน ${count} ข้อ`,
    `ระดับความยาก: ${DIFFICULTY_LABEL[difficulty] ?? DIFFICULTY_LABEL.normal}`,
  ];

  if (topic) lines.push(`หัวข้อ: ${topic}`);
  if (sourceText) {
    lines.push(`เนื้อหาที่ใช้เป็นฐานในการออกข้อสอบ:\n"""\n${sourceText}\n"""`);
  }

  lines.push("ตอบเป็น JSON ตาม schema เท่านั้น");
  return lines.join("\n\n");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      password?: unknown;
      topic?: unknown;
      sourceText?: unknown;
      count?: unknown;
      difficulty?: unknown;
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

    const topic =
      typeof body.topic === "string" ? body.topic.trim().slice(0, 200) : "";
    const sourceText =
      typeof body.sourceText === "string"
        ? body.sourceText.trim().slice(0, 6000)
        : "";

    if (!topic && !sourceText) {
      return NextResponse.json(
        { error: "บอกหัวข้อที่จะสอบมาสักหน่อยสิยะ!" },
        { status: 400 },
      );
    }

    // Quiz มี 5 ข้อตายตัว และความยากให้ประเมินจากเนื้อหาเอง
    const count = 5;
    const difficulty =
      typeof body.difficulty === "string" &&
      body.difficulty in DIFFICULTY_LABEL
        ? body.difficulty
        : "auto";

    const prompt = buildPrompt(topic, sourceText, count, difficulty);
    const persona = getPersona(
      typeof body.personaId === "string" ? body.personaId : undefined,
    );
    const quizSystem = buildQuizSystem(persona);
    let lastError: unknown = null;
    const candidates = isAllowedModel(body.model) ? [body.model] : MODELS;
    // ไม่รอโมเดลตัวไหนเกิน 45 วิ และทั้งคำขอไม่เกิน ~150 วิ กันหน้าจอค้างตอนออกข้อสอบ
    const deadline = Date.now() + 150_000;

    for (const modelName of candidates) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: quizSystem,
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
          },
        });

        const result = await model.generateContent(prompt, {
          signal: AbortSignal.timeout(Math.min(45_000, remaining)),
        });
        const questions = parseQuestions(result.response.text(), count);

        if (questions.length === 0) {
          throw new Error("แปลงข้อสอบเป็น JSON ไม่สำเร็จ");
        }

        if (process.env.NODE_ENV !== "production") {
          console.log(`[quiz] ใช้โมเดล ${modelName}`);
        }
        return NextResponse.json(
          { questions },
          { headers: { "X-Model-Used": modelName } },
        );
      } catch (err: unknown) {
        lastError = err;
        const errorObj = err as { status?: number; message?: string };
        console.warn(
          `[quiz] โมเดล ${modelName} ไม่พร้อมใช้งาน (${errorObj?.status}) กำลังสลับตัวสำรอง...`,
        );
        if (errorObj?.message?.includes("API_KEY_INVALID")) throw err;
      }
    }

    console.error("[quiz] ทุกโมเดลไม่พร้อมใช้งาน:", lastError);
    return NextResponse.json(
      {
        error:
          "ชิ! ตอนนี้คนแย่งใช้เซิร์ฟเวอร์เยอะ ออกข้อสอบไม่ได้เลย รอแป๊บแล้วลองใหม่นะยะ!",
      },
      { status: 503 },
    );
  } catch (error) {
    console.error("[quiz] API error:", error);
    return NextResponse.json(
      { error: "ชิ! ระบบรวนนิดหน่อย ลองสร้างข้อสอบใหม่อีกทีนะยะ!" },
      { status: 500 },
    );
  }
}
