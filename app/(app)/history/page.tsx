"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Download,
  Flame,
  GraduationCap,
  MessageSquareText,
  Pin,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  clearAll,
  exportData,
  setActiveSession,
  useStudyStore,
} from "@/lib/store/sessions";
import {
  computeStreak,
  dayKey,
  formatDayLabel,
  formatFullDate,
} from "@/lib/utils/date";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { QuizReviewDialog } from "@/components/quiz/QuizReviewDialog";
import { PersonaAvatar } from "@/components/ui/YuiAvatar";
import { getPersona } from "@/lib/personas";
import { Heatmap } from "@/components/history/Heatmap";
import { StatCard } from "@/components/history/StatCard";
import type { QuizSession } from "@/lib/types";

export default function HistoryPage() {
  const router = useRouter();
  const { sessions, days, quizzes, todayKey } = useStudyStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const [reviewQuiz, setReviewQuiz] = useState<QuizSession | null>(null);

  const totalQuestions = useMemo(
    () =>
      sessions.reduce(
        (sum, session) =>
          sum + session.messages.filter((item) => item.role === "user").length,
        0,
      ),
    [sessions],
  );

  const streak = useMemo(
    () => computeStreak(days, todayKey),
    [days, todayKey],
  );
  const todayCount = days.find((day) => day.date === todayKey)?.questions ?? 0;

  const recent = useMemo(
    () => [...sessions].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6),
    [sessions],
  );

  const recentQuizzes = useMemo(
    () =>
      [...quizzes]
        .sort(
          (a, b) =>
            (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt),
        )
        .slice(0, 5),
    [quizzes],
  );

  const openSession = (id: string) => {
    setActiveSession(id);
    router.push("/");
  };

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `yui-history-${dayKey()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="scroll-thin flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label="กลับไปหน้าแชต"
              className="rounded-xl border border-foreground/[0.08] p-2 text-foreground/60 transition hover:border-pink-400/30 hover:bg-pink-500/10 hover:text-foreground"
            >
              <ArrowLeft size={16} />
            </Link>
            <div>
              <h1 className="text-lg font-semibold leading-tight text-foreground">
                ประวัติการใช้งาน
              </h1>
              <p className="mt-0.5 text-[11px] text-foreground/40">
                ดูว่าที่ผ่านมานายเรียนอะไรไปบ้าง
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-full border border-foreground/[0.08] px-3 py-1.5 text-[11.5px] text-foreground/65 transition hover:border-pink-400/30 hover:bg-pink-500/10 hover:text-foreground"
            >
              <Download size={13} />
              export JSON
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={sessions.length === 0}
              className="flex items-center gap-1.5 rounded-full border border-rose-400/20 px-3 py-1.5 text-[11.5px] text-rose-200/80 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={13} />
              ลบทั้งหมด
            </button>
          </div>
        </div>

        {sessions.length === 0 && quizzes.length === 0 ? (
          <div className="glass mt-6 rounded-3xl p-8 text-center">
            <Sparkles size={22} className="mx-auto mb-3 text-pink-300/80" />
            <h2 className="text-[15px] font-medium text-foreground">
              ยังไม่มีประวัติการเรียน
            </h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-foreground/50">
              เริ่มถามยูอิสักข้อ แล้วสถิติจะมาแสดงตรงนี้เอง
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-600 to-pink-500 px-4 py-2 text-[12.5px] font-medium text-white transition hover:from-pink-500 hover:to-pink-400"
            >
              ไปถามยูอิ <ChevronRight size={14} />
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              <StatCard
                label="แชตทั้งหมด"
                value={sessions.length.toLocaleString("th-TH")}
                hint="นับเฉพาะที่ยังเก็บอยู่"
                icon={MessageSquareText}
                accent
              />
              <StatCard
                label="คำถามทั้งหมด"
                value={totalQuestions.toLocaleString("th-TH")}
                hint="ทุกวิชารวมกัน"
                icon={CalendarDays}
              />
              <StatCard
                label="เรียนติดกัน"
                value={`${streak} วัน`}
                hint={streak > 0 ? "รักษาไว้สิยะ" : "เริ่มวันนี้เลย"}
                icon={Flame}
              />
              <StatCard
                label="วันนี้"
                value={`${todayCount} ข้อ`}
                hint="ทำได้แค่ไหนก็ดีแล้วนะ"
                icon={Sparkles}
              />
            </div>

            <div className="glass mt-3 rounded-3xl p-5">
              <Heatmap days={days} todayKey={todayKey} />
            </div>

            {sessions.length > 0 ? (
              <div className="mt-3 rounded-3xl border border-foreground/[0.07] bg-foreground/[0.025] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-medium text-foreground">
                    แชตล่าสุด
                  </h3>
                  <span className="text-[10.5px] text-foreground/35">
                    ทั้งหมด {sessions.length} แชต
                  </span>
                </div>

                <div className="mt-3 divide-y divide-foreground/[0.05]">
                  {recent.map((session) => (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => openSession(session.id)}
                      className="group flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-foreground/[0.02]"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-pink-400/20 bg-pink-500/10 text-pink-200">
                        {session.pinned ? (
                          <Pin size={13} />
                        ) : (
                          <MessageSquareText size={13} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] text-foreground/85">
                          {session.title}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-[10.5px] text-foreground/35">
                          <PersonaAvatar
                            personaId={session.personaId}
                            size={14}
                          />
                          <span className="truncate">
                            {formatFullDate(session.updatedAt)} ·{" "}
                            {session.messages.length} ข้อความ ·{" "}
                            {getPersona(session.personaId).name}
                          </span>
                        </span>
                      </span>
                      <span className="hidden text-[10.5px] text-foreground/30 sm:block">
                        {formatDayLabel(dayKey(new Date(session.updatedAt)))}
                      </span>
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-foreground/20 transition group-hover:text-pink-200"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {quizzes.length > 0 ? (
              <div className="mt-3 rounded-3xl border border-foreground/[0.07] bg-foreground/[0.025] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-medium text-foreground">
                    Quiz ล่าสุด
                  </h3>
                  <span className="text-[10.5px] text-foreground/35">
                    ทั้งหมด {quizzes.length} ชุด
                  </span>
                </div>

                <div className="mt-3 divide-y divide-foreground/[0.05]">
                  {recentQuizzes.map((quiz) => (
                    <button
                      key={quiz.id}
                      type="button"
                      onClick={() => setReviewQuiz(quiz)}
                      className="group flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-foreground/[0.02]"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-pink-400/20 bg-pink-500/10 text-pink-200">
                        <GraduationCap size={13} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] text-foreground/85">
                          {quiz.title}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] text-foreground/35">
                          {formatFullDate(quiz.completedAt ?? quiz.createdAt)} ·{" "}
                          {quiz.questions.length} ข้อ ·{" "}
                          {getPersona(quiz.personaId).name}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12px] font-medium text-pink-200">
                        {quiz.score ?? 0}/{quiz.questions.length}
                      </span>
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-foreground/20 transition group-hover:text-pink-200"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="ลบประวัติทั้งหมด?"
        description="แชตทุกอันและสถิติการใช้งานจะถูกลบถาวร กู้คืนไม่ได้นะยะ — แนะนำ export เก็บไว้ก่อน"
        confirmLabel="ลบทั้งหมด"
        tone="danger"
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAll();
          setConfirmClear(false);
        }}
      />

      <QuizReviewDialog
        quiz={reviewQuiz}
        onClose={() => setReviewQuiz(null)}
        onNewSet={
          reviewQuiz?.sourceMessageId && reviewQuiz.sessionId
            ? () => {
                const sourceId = reviewQuiz.sourceMessageId;
                const targetSessionId = reviewQuiz.sessionId;
                if (!sourceId || !targetSessionId) return;
                try {
                  window.sessionStorage.setItem(
                    "yui:pending-quiz-source",
                    sourceId,
                  );
                } catch {
                  /* ignore */
                }
                setReviewQuiz(null);
                setActiveSession(targetSessionId);
                router.push("/");
              }
            : undefined
        }
      />
    </div>
  );
}
