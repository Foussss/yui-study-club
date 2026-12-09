"use client";

import { useSyncExternalStore } from "react";
import type {
  Attachment,
  DayUsage,
  Message,
  MessageRole,
  QuizSession,
  Session,
  StudyState,
} from "@/lib/types";
import { dayKey } from "@/lib/utils/date";
import { isPersonaId, type PersonaId } from "@/lib/personas";

const STORAGE_KEY = "yui-studyclub:v1";
const VERSION = 3;
const MAX_SESSIONS = 100;
const MAX_DAYS = 400;
const MAX_QUIZZES = 50;
const MAX_TITLE = 48;

type State = StudyState & { hydrated: boolean; todayKey: string };

const SERVER_STATE: State = {
  version: VERSION,
  activeId: null,
  activePersonaId: "yui",
  sessions: [],
  days: [],
  quizzes: [],
  hydrated: false,
  todayKey: "",
};

let state: State = SERVER_STATE;
const listeners = new Set<() => void>();

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function titleFromText(text: string): string {
  const clean = text
    .replace(/[#*_>`$\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return "แชตใหม่";
  return clean.length > MAX_TITLE ? `${clean.slice(0, MAX_TITLE)}…` : clean;
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    const snapshot: StudyState = {
      version: VERSION,
      activeId: state.activeId,
      activePersonaId: state.activePersonaId,
      sessions: state.sessions,
      days: state.days,
      quizzes: state.quizzes,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    console.warn("[yui] บันทึกประวัติไม่สำเร็จ (storage อาจเต็ม)", error);
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function set(partial: Partial<State>): void {
  state = { ...state, ...partial };
  persist();
  emit();
}

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<Session>;
  return (
    typeof session.id === "string" &&
    typeof session.title === "string" &&
    Array.isArray(session.messages)
  );
}

function isDayUsage(value: unknown): value is DayUsage {
  if (!value || typeof value !== "object") return false;
  const day = value as Partial<DayUsage>;
  return typeof day.date === "string" && typeof day.questions === "number";
}

function isQuizSession(value: unknown): value is QuizSession {
  if (!value || typeof value !== "object") return false;
  const quiz = value as Partial<QuizSession>;
  return (
    typeof quiz.id === "string" &&
    typeof quiz.title === "string" &&
    Array.isArray(quiz.questions) &&
    Array.isArray(quiz.answers)
  );
}

function readStorage(): StudyState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StudyState>;
    return {
      version: VERSION,
      activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
      activePersonaId: isPersonaId(parsed.activePersonaId)
        ? parsed.activePersonaId
        : "yui",
      sessions: Array.isArray(parsed.sessions)
        ? parsed.sessions.filter(isSession).slice(0, MAX_SESSIONS)
        : [],
      days: Array.isArray(parsed.days)
        ? parsed.days.filter(isDayUsage).slice(-MAX_DAYS)
        : [],
      quizzes: Array.isArray(parsed.quizzes)
        ? parsed.quizzes.filter(isQuizSession).slice(0, MAX_QUIZZES)
        : [],
    };
  } catch (error) {
    console.warn("[yui] อ่านประวัติไม่สำเร็จ", error);
    return null;
  }
}

if (typeof window !== "undefined") {
  const stored = readStorage();
  state = {
    version: VERSION,
    activeId: stored?.activeId ?? null,
    activePersonaId: stored?.activePersonaId ?? "yui",
    sessions: stored?.sessions ?? [],
    days: stored?.days ?? [],
    quizzes: stored?.quizzes ?? [],
    hydrated: true,
    todayKey: dayKey(),
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): State {
  return state;
}

function getServerSnapshot(): State {
  return SERVER_STATE;
}

export function useStudyStore(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/* ------------------------------- actions ------------------------------- */

export function createSession(
  firstText: string,
  personaId: PersonaId = state.activePersonaId,
): string {
  const now = Date.now();
  const session: Session = {
    id: uid(),
    personaId,
    title: titleFromText(firstText),
    createdAt: now,
    updatedAt: now,
    pinned: false,
    messages: [],
  };

  set({
    sessions: [session, ...state.sessions].slice(0, MAX_SESSIONS),
    activeId: session.id,
  });

  return session.id;
}

export function setActiveSession(id: string | null): void {
  if (state.activeId === id) return;
  set({ activeId: id });
}

/**
 * เลือกผู้สอน: ถ้าแชตปัจจุบันยังว่างให้เปลี่ยนคนของแชตนั้นเลย
 * ถ้ามีข้อความแล้วให้เปิดแชตใหม่ผูกกับคนใหม่ทันที (แชตเดิมไม่ถูกแก้)
 * คืนค่า id ของแชตที่กลายเป็นแชตปัจจุบัน (null = ยังไม่มีแชต)
 */
export function selectPersona(personaId: PersonaId): string | null {
  const active = state.sessions.find((item) => item.id === state.activeId);

  if (active && active.messages.length === 0) {
    set({
      activePersonaId: personaId,
      sessions: state.sessions.map((item) =>
        item.id === active.id ? { ...item, personaId } : item,
      ),
    });
    return active.id;
  }

  if (active) {
    const now = Date.now();
    const session: Session = {
      id: uid(),
      personaId,
      title: titleFromText(""),
      createdAt: now,
      updatedAt: now,
      pinned: false,
      messages: [],
    };
    set({
      sessions: [session, ...state.sessions].slice(0, MAX_SESSIONS),
      activeId: session.id,
      activePersonaId: personaId,
    });
    return session.id;
  }

  set({ activePersonaId: personaId });
  return null;
}

export function appendMessage(
  sessionId: string,
  role: MessageRole,
  text: string,
  attachments?: Attachment[],
): string {
  const message: Message = {
    id: uid(),
    role,
    text,
    createdAt: Date.now(),
    ...(attachments && attachments.length > 0 ? { attachments } : {}),
  };

  const sessions = state.sessions.map((session) =>
    session.id === sessionId
      ? {
          ...session,
          messages: [...session.messages, message],
          updatedAt: message.createdAt,
        }
      : session,
  );

  set({ sessions });
  return message.id;
}

export function renameSession(id: string, title: string): void {
  const clean = title.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!clean) return;

  set({
    sessions: state.sessions.map((session) =>
      session.id === id ? { ...session, title: clean } : session,
    ),
  });
}

export function togglePin(id: string): void {
  set({
    sessions: state.sessions.map((session) =>
      session.id === id ? { ...session, pinned: !session.pinned } : session,
    ),
  });
}

export function deleteSession(id: string): void {
  set({
    sessions: state.sessions.filter((session) => session.id !== id),
    activeId: state.activeId === id ? null : state.activeId,
  });
}

export function clearAll(): void {
  set({
    sessions: [],
    days: [],
    quizzes: [],
    activeId: null,
    activePersonaId: "yui",
  });
}

/** บันทึกผล Quiz ใหม่ (เก็บล่าสุดก่อน) — 1 คำตอบของยูอิ มี Quiz ได้แค่ชุดเดียว */
export function saveQuiz(quiz: QuizSession): void {
  const rest = state.quizzes.filter(
    (item) =>
      item.id !== quiz.id &&
      (!quiz.sourceMessageId ||
        item.sourceMessageId !== quiz.sourceMessageId),
  );
  set({ quizzes: [quiz, ...rest].slice(0, MAX_QUIZZES) });
}

export function deleteQuiz(id: string): void {
  set({ quizzes: state.quizzes.filter((quiz) => quiz.id !== id) });
}

/** ตัดคำตอบท้ายสุดออกก่อน regenerate */
export function removeTrailingModelMessages(sessionId: string): void {
  set({
    sessions: state.sessions.map((session) => {
      if (session.id !== sessionId) return session;
      const messages = [...session.messages];
      while (messages.length > 0 && messages[messages.length - 1].role === "model") {
        messages.pop();
      }
      return { ...session, messages, updatedAt: Date.now() };
    }),
  });
}

/** +1 คำถามของวันนั้น (ใช้ทำสถิติ streak / heatmap) */
export function recordQuestion(date = dayKey()): void {
  const exists = state.days.some((day) => day.date === date);
  const days = exists
    ? state.days.map((day) =>
        day.date === date ? { ...day, questions: day.questions + 1 } : day,
      )
    : [...state.days, { date, questions: 1 }];

  days.sort((a, b) => a.date.localeCompare(b.date));
  set({ days: days.slice(-MAX_DAYS), todayKey: date });
}

export function exportData(): string {
  const snapshot: StudyState = {
    version: VERSION,
    activeId: state.activeId,
    activePersonaId: state.activePersonaId,
    sessions: state.sessions,
    days: state.days,
    quizzes: state.quizzes,
  };
  return JSON.stringify(snapshot, null, 2);
}
