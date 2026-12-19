"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { clearAuth, getPassword } from "@/lib/auth";
import { saveQuiz } from "@/lib/store/sessions";
import { Markdown } from "@/components/chat/Markdown";
import { QuizRecap } from "./QuizRecap";
import { PersonaAvatar } from "@/components/ui/YuiAvatar";
import { normalizeChemicalFormulas } from "@/lib/utils/formula";
import { getPersona, type PersonaId } from "@/lib/personas";
import type { QuizQuestion } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

type Step = "setup" | "loading" | "playing" | "result";

type InlineQuizProps = {
  onClose: () => void;
  seedTopic?: string;
  seedSource?: string;
  sessionId?: string | null;
  /** รหัสข้อความคำตอบของยูอิที่เป็นต้นทาง (1 Quiz ต่อ 1 คำตอบ) */
  sourceMessageId?: string | null;
  /** ผู้สอนที่ออก Quiz ชุดนี้ */
  personaId?: PersonaId;
};

export function InlineQuiz({
  onClose,
  seedTopic,
  seedSource,
  sessionId,
  sourceMessageId,
  personaId,
}: InlineQuizProps) {
  const router = useRouter();
  const persona = getPersona(personaId);

  const [step, setStep] = useState<Step>("setup");
  const [topic, setTopic] = useState(seedTopic ?? "");
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const savedRef = useRef(false);
  const quizIdRef = useRef(crypto.randomUUID());
  const autoStartedRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    onClose();
  }, [onClose]);

  useEffect(() => {
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const start = useCallback(async () => {
    const cleanTopic = topic.trim();
    const effectiveTopic = cleanTopic === "แชตใหม่" ? "" : cleanTopic;
    if (!effectiveTopic && !seedSource) {
      setError("บอกหัวข้อที่จะสอบมาสักหน่อยสิยะ!");
      return;
    }

    const password = getPassword();
    if (!password) {
      router.replace("/unlock");
      return;
    }

    setStep("loading");
    setError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          topic: effectiveTopic,
          sourceText: seedSource ?? "",
          count: 5,
          difficulty: "auto",
          personaId: persona.id,
        }),
        signal: controller.signal,
      });

      if (response.status === 401) {
        clearAuth();
        router.replace("/unlock");
        return;
      }

      if (!response.ok) {
        let message =
          persona.id === "aria"
            ? "อาเรียออกข้อสอบไม่ได้ ลองใหม่อีกทีนะคะ"
            : "ยูอิออกข้อสอบไม่ได้ ลองใหม่อีกทีนะยะ";
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          /* ไม่มี JSON body */
        }
        throw new Error(message);
      }

      const data = (await response.json()) as { questions?: QuizQuestion[] };
      const list = Array.isArray(data.questions) ? data.questions : [];
      if (list.length === 0) {
        throw new Error("ข้อสอบที่ได้มาไม่ครบ ลองสร้างใหม่อีกทีนะยะ");
      }

      setQuizTitle(effectiveTopic || "Quiz จากบทเรียน");
      setQuestions(list);
      setAnswers(new Array(list.length).fill(null));
      setCurrent(0);
      setStep("playing");
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(
        caught instanceof Error ? caught.message : "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ยะ!",
      );
      setStep("setup");
    } finally {
      abortRef.current = null;
    }
  }, [topic, seedSource, persona.id, router]);

  // เปิด Quiz จากคำตอบของผู้สอน: เริ่มออกข้อสอบทันที ไม่ต้องผ่านหน้าเลือกหัวข้อ
  useEffect(() => {
    if (!seedSource || autoStartedRef.current) return;
    autoStartedRef.current = true;
    void start();
    return () => {
      autoStartedRef.current = false;
      abortRef.current?.abort();
    };
  }, [seedSource, start]);

  const selectChoice = useCallback(
    (index: number) => {
      setAnswers((previous) => {
        if (previous[current] !== null) return previous;
        const next = [...previous];
        next[current] = index;
        return next;
      });
    },
    [current],
  );

  const isAnswered = answers[current] !== null;

  const headerScore = questions.reduce(
    (sum, question, index) =>
      sum + (answers[index] === question.answerIndex ? 1 : 0),
    0,
  );

  const toggleCollapsed = () => {
    setCollapsed((value) => !value);
  };

  // ตอบแล้วกล่องเฉลยจะดันปุ่มถัดไปลงล่าง: เลื่อนจอลงนิดเดียวให้ปุ่มอยู่ในจอ กดต่อได้เลย
  useEffect(() => {
    if (!isAnswered) return;
    const frame = requestAnimationFrame(() => {
      nextButtonRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [isAnswered]);

  const next = useCallback(() => {
    if (answers[current] === null) return;

    if (current < questions.length - 1) {
      setCurrent((value) => value + 1);
      return;
    }

    if (savedRef.current) return;
    savedRef.current = true;

    const score = questions.reduce(
      (sum, question, index) =>
        sum + (answers[index] === question.answerIndex ? 1 : 0),
      0,
    );

    saveQuiz({
      id: quizIdRef.current,
      sessionId: sessionId ?? null,
      personaId: persona.id,
      ...(sourceMessageId ? { sourceMessageId } : {}),
      ...(seedSource ? { sourceText: seedSource.slice(0, 1500) } : {}),
      title: quizTitle,
      createdAt: Date.now(),
      questions,
      answers,
      completedAt: Date.now(),
      score,
    });

    setStep("result");
  }, [
    answers,
    current,
    persona.id,
    questions,
    quizTitle,
    seedSource,
    sessionId,
    sourceMessageId,
  ]);

  useEffect(() => {
    if (step !== "playing") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key >= "1" && key <= "4") {
        selectChoice(Number(key) - 1);
      } else if (key >= "a" && key <= "d") {
        selectChoice(key.charCodeAt(0) - 97);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, selectChoice]);

  /** ลองอีกครั้ง: เล่นชุดเดิมซ้ำโดยไม่เปลี่ยนคำถาม */
  const retrySame = () => {
    setAnswers(new Array(questions.length).fill(null));
    setCurrent(0);
    savedRef.current = false;
    setStep("playing");
  };

  /** แบบทดสอบใหม่: ออกชุดใหม่ 5 ข้อทันที (ถ้าไม่มีหัวข้อให้กลับไปกรอกก่อน) */
  const newSet = () => {
    quizIdRef.current = crypto.randomUUID();
    setQuestions([]);
    setAnswers([]);
    setCurrent(0);
    setError(null);
    savedRef.current = false;
    if (seedSource || topic.trim()) {
      void start();
    } else {
      setStep("setup");
    }
  };

  return (
    <div
      ref={cardRef}
      data-persona={persona.id}
      className="quiz-surface animate-fade-up mt-3 scroll-mt-24 p-5"
    >
      <div className="flex items-center gap-2.5">
          <span className="font-hand grid h-9 w-9 shrink-0 place-items-center text-[15px] text-[var(--quiz-ink)]">
            {persona.id === "aria" ? "A" : "Y"}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[14px] font-semibold leading-tight text-foreground">
              {step === "playing" || step === "result"
                ? quizTitle || "Quiz"
                : "Quiz"}
            </h2>
            <p className="font-hand mt-0.5 text-[14px] leading-tight text-[var(--quiz-ink)]">
              {step === "setup"
                ? `ให้${persona.name}ออกข้อสอบให้ทำ`
                : step === "loading"
                  ? `${persona.name}กำลังออกข้อสอบ...`
                  : step === "playing"
                    ? `ข้อ ${current + 1} · ${persona.id === "aria" ? "อยู่กับเค้านะคะ" : "ฟังให้ดีนะยะ"}`
                    : `คะแนน ${headerScore} จาก ${questions.length}`}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "ขยายหน้าต่าง Quiz" : "ย่อหน้าต่าง Quiz"}
            title={collapsed ? "ขยายหน้าต่าง Quiz" : "ย่อหน้าต่าง Quiz"}
            className="rounded-full p-1.5 text-foreground/45 transition hover:bg-foreground/10 hover:text-foreground"
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>

        <div
          className={cn(
            "grid transform-gpu transition-[grid-template-rows] [will-change:grid-template-rows]",
            collapsed
              ? "grid-rows-[0fr] duration-[180ms] ease-[var(--ease-accelerate)]"
              : "grid-rows-[1fr] duration-[320ms] ease-[var(--ease-decelerate)]",
          )}
        >
          <div
            className="min-h-0 overflow-hidden"
            inert={collapsed}
            aria-hidden={collapsed}
          >
            <div
              className={cn(
                "transition-opacity",
                collapsed
                  ? "pointer-events-none opacity-0 duration-[120ms]"
                  : "opacity-100 duration-[240ms] ease-[var(--ease-decelerate)]",
              )}
            >
              <div className="mt-4">
          {step === "setup" ? (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="quiz-topic"
                  className="mb-1.5 block text-[11.5px] text-foreground/55"
                >
                  หัวข้อที่จะสอบ
                </label>
                <input
                  id="quiz-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="เช่น อนุพันธ์, กฎลูกโซ่, เคมี ม.5"
                  className="w-full rounded-2xl border border-foreground/[0.08] bg-foreground/[0.04] px-3.5 py-2.5 text-[13px] text-foreground placeholder-foreground/30 outline-none transition focus:border-foreground/30"
                />
                {seedSource ? (
                  <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-foreground/50">
                    <Sparkles size={12} className="mt-0.5 shrink-0" />
                    จะใช้เนื้อหาจากคำตอบล่าสุดของ{persona.name}เป็นฐานให้ด้วย
                  </p>
                ) : null}
              </div>

              {error ? (
                <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[11.5px] leading-relaxed text-rose-100">
                  {error}
                </p>
              ) : null}

              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[12.5px] font-medium text-background transition hover:opacity-85"
              >
                <GraduationCap size={16} />
                {error
                  ? "ลองสร้างใหม่อีกครั้ง"
                  : persona.id === "aria"
                    ? "อาเรียขอถามเธอค่ะ"
                    : "ยูอิออกข้อสอบให้"}
              </button>
            </div>
          ) : null}

          {step === "loading" ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <Loader2 size={26} className="animate-spin text-foreground/50" />
              <p className="text-[12.5px] text-foreground/60">
                {persona.name}กำลังออกข้อสอบ...{" "}
                {persona.id === "aria" ? "รอแป๊บนึงนะคะ" : "รอแป๊บนะยะ"}
              </p>
              <button
                type="button"
                onClick={close}
                className="mt-1 rounded-full border border-foreground/10 px-3.5 py-1.5 text-[11.5px] text-foreground/55 transition hover:bg-foreground/[0.06] hover:text-foreground"
              >
                ยกเลิก
              </button>
            </div>
          ) : null}

          {step === "playing" ? (
            <div>
              <h3 className="text-[15px] font-normal leading-relaxed text-foreground">
                <Markdown inline>
                  {normalizeChemicalFormulas(questions[current].question)}
                </Markdown>
              </h3>

              <div className="mt-4 space-y-2.5">
                {questions[current].choices.map((choice, index) => {
                  const picked = answers[current] === index;
                  const correct = questions[current].answerIndex === index;
                  const showCorrect = isAnswered && correct;
                  const showWrong = isAnswered && picked && !correct;

                  return (
                    <button
                      key={`${questions[current].id}-${index}`}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => selectChoice(index)}
                      className={cn(
                        "flex w-full items-center gap-3 border-b border-foreground/10 px-1 py-3 text-left text-[13px] leading-relaxed transition last:border-b-0",
                        showCorrect
                          ? "text-emerald-200"
                          : showWrong
                            ? "text-rose-200"
                            : "text-foreground/80",
                        !isAnswered && "hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "font-hand grid h-7 w-7 shrink-0 place-items-center rounded-[3px] border border-foreground/20 text-[17px] leading-none text-[var(--quiz-ink)]",
                          showCorrect
                            ? "border-emerald-400/40 text-emerald-200"
                            : showWrong
                              ? "border-rose-400/40 text-rose-200"
                              : "",
                        )}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Markdown inline>
                          {normalizeChemicalFormulas(choice)}
                        </Markdown>
                      </span>
                      {showCorrect ? (
                        <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
                      ) : null}
                      {showWrong ? (
                        <XCircle size={16} className="shrink-0 text-rose-300" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {isAnswered ? (
                <div
                  aria-live="polite"
                  className="animate-fade-up-soft mt-5 flex gap-3 border-l-2 border-[var(--quiz-ink)] pl-3"
                >
                  <PersonaAvatar
                    personaId={persona.id}
                    size={28}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <p className="font-hand text-[15px] leading-tight text-[var(--quiz-ink)]">
                      {answers[current] === questions[current].answerIndex
                        ? persona.id === "aria"
                          ? "ใช่แล้วค่ะ! คนเก่งของเค้า"
                          : "ถูกต้อง!"
                        : persona.id === "aria"
                          ? "ผิดแล้วค่ะ! อย่ามึนสิคะ"
                          : "ผิดแล้ว!"}
                    </p>
                    <p className="font-hand mt-1 text-[12px] text-foreground/45">
                      หมายเหตุจาก{persona.id === "aria" ? "เค้า" : persona.name}
                    </p>
                    {questions[current].explanation ? (
                      <div className="mt-1 text-[12.5px] leading-relaxed text-foreground/60">
                        <Markdown inline>
                          {normalizeChemicalFormulas(
                            questions[current].explanation,
                          )}
                        </Markdown>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <button
                ref={nextButtonRef}
                type="button"
                onClick={next}
                disabled={!isAnswered}
                className="mt-5 inline-flex items-center gap-1.5 border-b border-[var(--quiz-ink)] pb-1 text-[13px] font-medium text-[var(--quiz-ink)] transition hover:opacity-75 disabled:cursor-not-allowed disabled:border-foreground/20 disabled:text-foreground/30 disabled:hover:opacity-100"
              >
                {current < questions.length - 1 ? "ถัดไป" : "ดูผลคะแนน"}
              </button>
            </div>
          ) : null}

          {step === "result" ? (
            <div>
              <QuizRecap
                questions={questions}
                answers={answers}
                personaId={persona.id}
                sourceText={seedSource ? seedSource.slice(0, 1500) : undefined}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={retrySame}
                      className="border-b border-[var(--quiz-ink)] pb-1 text-[13px] font-medium text-[var(--quiz-ink)] transition hover:opacity-75"
                    >
                      ทำชุดเดิมอีกที
                    </button>
                    <button
                      type="button"
                      onClick={newSet}
                      className="border-b border-foreground/30 pb-1 text-[13px] font-medium text-foreground/75 transition hover:text-foreground"
                    >
                      ให้กระดาษใหม่
                    </button>
                  </>
                }
              />
            </div>
          ) : null}
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
