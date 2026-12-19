"use client";

import { useCallback, useEffect } from "react";
import { GraduationCap, X } from "lucide-react";
import { QuizRecap } from "./QuizRecap";
import type { QuizSession } from "@/lib/types";
import { formatFullDate } from "@/lib/utils/date";

type QuizReviewDialogProps = {
  quiz: QuizSession | null;
  onClose: () => void;
  /** สร้างชุดใหม่แทนชุดนี้ (ผูกกับคำตอบต้นทางเดิมถ้ามี) */
  onNewSet?: () => void;
};

export function QuizReviewDialog({ quiz, onClose, onNewSet }: QuizReviewDialogProps) {
  if (!quiz) return null;
  return (
    <QuizReviewDialogBody
      key={quiz.id}
      quiz={quiz}
      onClose={onClose}
      onNewSet={onNewSet}
    />
  );
}

function QuizReviewDialogBody({
  quiz,
  onClose,
  onNewSet,
}: {
  quiz: QuizSession;
  onClose: () => void;
  onNewSet?: () => void;
}) {
  const close = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  const score =
    quiz.score ??
    quiz.questions.reduce(
      (sum, question, index) =>
        sum + (quiz.answers[index] === question.answerIndex ? 1 : 0),
      0,
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-5">
      <button
        type="button"
        aria-label="ปิดหน้าต่างดู Quiz"
        className="absolute inset-0 cursor-default bg-[var(--scrim)] backdrop-blur-sm"
        onClick={close}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Quiz: ${quiz.title}`}
        className="quiz-surface animate-fade-up relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl"
      >
        <div className="flex items-center gap-2.5 border-b border-foreground/[0.07] px-5 py-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-foreground/10 bg-foreground/[0.04] text-foreground/60">
            <GraduationCap size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[14px] font-semibold leading-tight text-foreground">
              {quiz.title}
            </h2>
            <p className="mt-0.5 text-[10.5px] text-foreground/40">
              {formatFullDate(quiz.completedAt ?? quiz.createdAt)} ·{" "}
              {quiz.questions.length} ข้อ · คะแนน {score}/
              {quiz.questions.length}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="ปิด"
            className="rounded-full p-1.5 text-foreground/45 transition hover:bg-foreground/10 hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <QuizRecap
            questions={quiz.questions}
            answers={quiz.answers}
            score={quiz.score}
            personaId={quiz.personaId}
            sourceText={quiz.sourceText}
          />

          {onNewSet ? (
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={close}
                className="flex-1 rounded-full border border-foreground/15 py-2.5 text-[12.5px] font-medium text-foreground/80 transition hover:bg-foreground/[0.05] hover:text-foreground"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={onNewSet}
                className="flex-1 rounded-full bg-foreground py-2.5 text-[12.5px] font-medium text-background transition hover:opacity-85"
              >
                สร้างชุดใหม่
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={close}
              className="mt-5 w-full rounded-full bg-foreground py-2.5 text-[12.5px] font-medium text-background transition hover:opacity-85"
            >
              ปิด
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
