"use client";

import { useState, type ReactNode } from "react";
import {
  CheckCircle2,
  Lightbulb,
  XCircle,
} from "lucide-react";
import { Markdown } from "@/components/chat/Markdown";
import { PersonaAvatar } from "@/components/ui/YuiAvatar";
import { normalizeChemicalFormulas } from "@/lib/utils/formula";
import { getPersona, type Persona, type PersonaId } from "@/lib/personas";
import type { QuizQuestion } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

function praisePool(persona: Persona, score: number, total: number): string[] {
  if (total <= 0) return persona.praise.fail;
  const ratio = score / total;

  if (ratio >= 1) return persona.praise.perfect;
  if (ratio >= 0.7) return persona.praise.good;
  if (ratio >= 0.5) return persona.praise.mid;
  if (ratio > 0) return persona.praise.low;
  return persona.praise.fail;
}

type QuizRecapProps = {
  questions: QuizQuestion[];
  answers: (number | null)[];
  score?: number;
  /** ผู้สอนของ Quiz นี้ (กำหนดน้ำเสียงคำชม) */
  personaId?: PersonaId;
  /** เนื้อหาคำตอบต้นทางของผู้สอน (ถ้า Quiz นี้สร้างจากคำตอบนั้น) */
  sourceText?: string;
  /** ปุ่มท้ายส่วนสรุป (เช่น ลองอีกครั้ง/แบบทดสอบใหม่) แสดงใต้คำชม */
  actions?: ReactNode;
};

/**
 * หน้าสรุปผล/รีวิว Quiz: คะแนน + คำชมตามจำนวนที่ถูก + สรุปเฉลยทีละข้อ
 * ใช้ร่วมกันทั้งหน้าจบ Quiz และหน้าย้อนหลัง
 */
export function QuizRecap({
  questions,
  answers,
  score,
  personaId,
  sourceText,
  actions,
}: QuizRecapProps) {
  const persona = getPersona(personaId);
  const computedScore =
    score ??
    questions.reduce(
      (sum, question, index) =>
        sum + (answers[index] === question.answerIndex ? 1 : 0),
      0,
    );

  const [praise] = useState<string>(() => {
    const pool = praisePool(persona, computedScore, questions.length);
    return pool[Math.floor(Math.random() * pool.length)] ?? "";
  });

  return (
    <div>
      <div className="flex flex-col items-center py-2 text-center">
        <PersonaAvatar personaId={persona.id} size={72} />
        <p className="mt-4 text-[26px] font-semibold leading-none text-[var(--quiz-ink)]">
          {computedScore} จาก {questions.length}
        </p>
        <p className="mt-2 text-[11px] text-foreground/45">
          {persona.id === "aria" ? "คะแนนที่เค้าให้" : "คะแนนจากยูอิ"}
        </p>
        <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-foreground/60">
          {praise}
        </p>
        {actions ? (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>

      {sourceText ? (
        <details className="mt-4 rounded-2xl border border-foreground/[0.08] bg-foreground/[0.03] px-3.5 py-3">
          <summary className="cursor-pointer text-[11.5px] text-foreground/60 marker:text-foreground/40">
            มาจากคำตอบต้นทาง — กดดูคำตอบของผู้สอน
          </summary>
          <div className="scroll-thin mt-2 max-h-56 overflow-y-auto [&_.markdown]:text-[12px] [&_.markdown]:leading-relaxed [&_.markdown]:text-foreground/65">
            <Markdown>{normalizeChemicalFormulas(sourceText)}</Markdown>
          </div>
        </details>
      ) : null}

      <ol className="mt-4 space-y-2.5">
        {questions.map((question, index) => {
          const picked = answers[index] ?? null;
          const correct = picked === question.answerIndex;
          const pickedChoice =
            picked !== null && picked >= 0 && picked < question.choices.length
              ? question.choices[picked]
              : "ยังไม่ได้ตอบ";

          return (
            <li
              key={question.id}
              className={cn(
                "rounded-2xl border px-3.5 py-3",
                correct
                  ? "border-emerald-400/25 bg-emerald-500/[0.07]"
                  : "border-rose-400/25 bg-rose-500/[0.07]",
              )}
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-foreground/40">
                  ข้อ {index + 1}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                    correct
                      ? "bg-emerald-500/15 text-emerald-200"
                      : "bg-rose-500/15 text-rose-200",
                  )}
                >
                  {correct ? (
                    <>
                      <CheckCircle2 size={11} /> ถูก
                    </>
                  ) : (
                    <>
                      <XCircle size={11} /> ผิด
                    </>
                  )}
                </span>
              </div>

              <div className="mt-2 text-[13px] font-medium leading-relaxed text-foreground">
                <Markdown inline>
                  {normalizeChemicalFormulas(question.question)}
                </Markdown>
              </div>

              <div className="mt-2 space-y-1 text-[12px] leading-relaxed">
                <p className="flex gap-1.5 text-foreground/60">
                  <span className="shrink-0 text-foreground/35">คำตอบของคุณ</span>
                  <span className="min-w-0">
                    <Markdown inline>
                      {normalizeChemicalFormulas(pickedChoice)}
                    </Markdown>
                  </span>
                </p>
                {!correct ? (
                  <p className="flex gap-1.5 text-emerald-100/90">
                    <span className="shrink-0 text-emerald-200/60">เฉลย</span>
                    <span className="min-w-0">
                      <Markdown inline>
                        {normalizeChemicalFormulas(
                          question.choices[question.answerIndex] ?? "-",
                        )}
                      </Markdown>
                    </span>
                  </p>
                ) : null}
                {question.explanation ? (
                  <p className="flex gap-1.5 pt-0.5 text-foreground/55">
                    <Lightbulb
                      size={12}
                      className="mt-0.5 shrink-0 text-foreground/35"
                    />
                    <span className="min-w-0">
                      <Markdown inline>
                        {normalizeChemicalFormulas(question.explanation)}
                      </Markdown>
                    </span>
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
