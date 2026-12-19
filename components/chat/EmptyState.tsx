"use client";

import { BookOpen, Calculator, FlaskConical, GraduationCap, HeartHandshake } from "lucide-react";
import { getPersona, type Persona } from "@/lib/personas";

const SUGGESTIONS = [
  {
    icon: Calculator,
    title: "อธิบายอนุพันธ์ให้ง่าย ๆ",
    desc: "ทำไม (x²)' ถึงเท่ากับ 2x",
    prompt: "อธิบายเรื่องอนุพันธ์ให้เข้าใจง่าย ๆ หน่อย ว่าทำไม (x²)' ถึงเท่ากับ 2x",
  },
  {
    icon: FlaskConical,
    title: "ติวเคมี ม.5 ก่อนสอบ",
    desc: "สรุปสูตรที่ออกสอบบ่อย",
    prompt: "ช่วยสรุปสูตรเคมี ม.5 ที่ออกสอบบ่อยให้หน่อย พร้อมจุดที่มักพลาด",
  },
  {
    icon: BookOpen,
    title: "ช่วยแก้สมการนี้ที",
    desc: "x² − 5x + 6 = 0",
    prompt: "ช่วยแก้สมการ x² - 5x + 6 = 0 แบบทีละขั้นให้หน่อย",
  },
  {
    icon: HeartHandshake,
    title: "ขอกำลังใจหน่อย",
    desc: "วันนี้เหนื่อยมาก ปลอบใจหน่อย",
    prompt: "วันนี้เหนื่อยมากเลย ขอกำลังใจหน่อยได้ไหม",
  },
];

export function EmptyState({
  onPick,
  onQuiz,
  persona: personaProp,
}: {
  onPick: (text: string) => void;
  onQuiz?: () => void;
  persona?: Persona;
}) {
  const persona = getPersona(personaProp?.id);
  return (
    <div className="flex min-h-[55vh] flex-col justify-center">
      <div className="mb-8 text-center">
        <span className="font-hand inline-flex items-center gap-1.5 rounded-full border border-pink-400/25 bg-pink-500/10 px-3 py-1 text-[13px] text-pink-200/90">
          <span className="h-1.5 w-1.5 rounded-full bg-pink-400" />
          Yui Study Club · {persona.name} เปิดอยู่
        </span>
        <h1 className="mt-4 text-2xl font-semibold leading-snug text-foreground sm:text-[30px]">
          {persona.greetingTitle}
        </h1>
        <p className="mt-2 text-[13px] font-light text-foreground/55 sm:text-sm">
          {persona.greetingText}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SUGGESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => onPick(item.prompt)}
              className="group glass flex items-start gap-3 rounded-3xl p-4 text-left transition hover:-translate-y-0.5 hover:bg-pink-500/20"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-pink-400/25 bg-pink-500/10 text-pink-200">
                <Icon size={15} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-foreground">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[11.5px] font-light text-foreground/50">
                  {item.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {onQuiz ? (
        <button
          type="button"
          onClick={onQuiz}
          className="mt-3 flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-pink-400/25 bg-pink-500/[0.04] py-2.5 text-[12px] text-pink-100/80 transition hover:border-pink-400/45 hover:bg-pink-500/10 hover:text-foreground"
        >
          <GraduationCap size={14} />
          หรือให้{persona.name}ออก Quiz ให้ทำก็ได้นะ
        </button>
      ) : null}
    </div>
  );
}
