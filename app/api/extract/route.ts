import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

/** 4MB — เผื่อไว้ต่ำกว่าเพดาน request ของ Vercel (~4.5MB) */
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_PAGES = 80;
/** เก็บข้อความที่สกัดได้เท่านี้พอ — เกินกว่านี้ตัดทิ้งเพื่อไม่ให้ localStorage บวม */
const MAX_TEXT = 8000;

function cleanupText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();

    const correctPassword = process.env.CHAT_PASSWORD;
    const password = form.get("password");
    if (!correctPassword || password !== correctPassword) {
      return NextResponse.json(
        { error: "รหัสผ่านผิดยะ! อย่าแอบเข้ามาสุ่มสี่สุ่มห้าสิ!" },
        { status: 401 },
      );
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "ไม่พบไฟล์ที่แนบมาลองใหม่อีกทีนะยะ!" },
        { status: 400 },
      );
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return NextResponse.json(
        { error: "ตอนนี้ยูอิอ่านได้แค่ไฟล์ PDF ก่อนนะยะ" },
        { status: 415 },
      );
    }

    if (file.size <= 0) {
      return NextResponse.json(
        { error: "ไฟล์นี้ว่างเปล่าเลยนะ ลองดูอีกทีสิ" },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "ไฟล์ใหญ่เกิน 4MB ยะ! ย่อไฟล์ก่อนแล้วค่อยแนบมาใหม่" },
        { status: 413 },
      );
    }

    let pages = 0;
    let text = "";

    try {
      const buffer = new Uint8Array(await file.arrayBuffer());
      const pdf = await getDocumentProxy(buffer);
      pages = pdf.numPages;

      if (pages > MAX_PAGES) {
        return NextResponse.json(
          {
            error: `ไฟล์นี้มี ${pages} หน้า เยอะเกินไปแล้วนะยะ (รับไม่เกิน ${MAX_PAGES} หน้า)`,
          },
          { status: 413 },
        );
      }

      const result = await extractText(pdf, { mergePages: true });
      if (typeof result.text === "string") text = result.text;
    } catch (error) {
      console.error("[extract] อ่าน PDF ไม่สำเร็จ:", error);
      return NextResponse.json(
        {
          error:
            "เปิดไฟล์ PDF นี้ไม่ได้นะยะ — อาจเป็นไฟล์เสียหรือใส่รหัสผ่านไว้ ลองแปลงใหม่ก่อน",
        },
        { status: 422 },
      );
    }

    const cleaned = cleanupText(text);
    if (cleaned.length < 20) {
      return NextResponse.json(
        {
          error:
            "ไฟล์นี้แทบไม่มีข้อความให้อ่านเลยนะ — ถ้าเป็น PDF สแกนรูป ยังต้องรอระบบ OCR ก่อน",
        },
        { status: 422 },
      );
    }

    const truncated = cleaned.length > MAX_TEXT;
    const sliced = truncated ? cleaned.slice(0, MAX_TEXT) : cleaned;

    return NextResponse.json({
      name: file.name,
      size: file.size,
      pages,
      text: sliced,
      truncated,
    });
  } catch (error) {
    console.error("[extract] API error:", error);
    return NextResponse.json(
      { error: "ชิ! ระบบรวนนิดหน่อย ลองแนบไฟล์ใหม่อีกทีนะยะ!" },
      { status: 500 },
    );
  }
}
