"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  Check,
  ChevronDown,
  ClipboardCheck,
  Copy,
  FileText,
  GraduationCap,
  History,
  Lock,
  Menu,
  Pin,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  appendMessage,
  createSession,
  recordQuestion,
  removeTrailingModelMessages,
  renameSession,
  selectPersona,
  useStudyStore,
} from "@/lib/store/sessions";
import { clearAuth, getPassword } from "@/lib/auth";
import { useShell } from "@/components/shell/shell-context";
import type { Attachment, Message, QuizSession } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Composer } from "./Composer";
import { EmptyState } from "./EmptyState";
import { Markdown } from "./Markdown";
import { InlineQuiz } from "@/components/quiz/InlineQuiz";
import { QuizReviewDialog } from "@/components/quiz/QuizReviewDialog";
import { normalizeChemicalFormulas } from "@/lib/utils/formula";
import { PersonaAvatar } from "@/components/ui/YuiAvatar";
import { PERSONAS, getPersona, type PersonaId } from "@/lib/personas";

const NO_MESSAGES: Message[] = [];
const MAX_PDF_BYTES = 4 * 1024 * 1024;

type InlineQuizState = {
  key: string;
  seedTopic: string;
  seedSource: string;
  sourceMessageId: string | null;
  personaId: PersonaId;
  sessionId: string | null;
};

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** ต่อข้อความจากไฟล์แนบให้โมเดลอ่าน (ใช้กับไฟล์ของเทิร์นปัจจุบันเท่านั้น) */
function attachmentBlock(attachments: Attachment[]): string {
  return attachments
    .filter((item) => item.kind === "pdf" && item.text)
    .map((item) => {
      const meta = item.pages ? ` (${item.pages} หน้า)` : "";
      const cut = item.truncated ? " — เนื้อหาถูกตัดบางส่วน" : "";
      return `[ไฟล์แนบ: ${item.name}${meta}${cut}]\n${item.text}`;
    })
    .join("\n\n");
}

/** ข้อความของข้อความเก่า — แนบเนื้อหาไฟล์เฉพาะไม่กี่ข้อความล่าสุด */
function messageWithFiles(
  message: Message,
  includeText: boolean,
): string {
  if (!message.attachments?.length) return message.text;

  const blocks = message.attachments.map((item) => {
    if (includeText && item.kind === "pdf" && item.text) {
      const meta = item.pages ? ` (${item.pages} หน้า)` : "";
      return `[ไฟล์แนบ: ${item.name}${meta}]\n${item.text}`;
    }
    return `[แนบไฟล์: ${item.name}]`;
  });

  return `${blocks.join("\n\n")}\n\n${message.text}`;
}

export function ChatView() {
  const router = useRouter();
  const { openNav } = useShell();
  const { sessions, activeId, quizzes, activePersonaId } = useStudyStore();

  const session = sessions.find((item) => item.id === activeId) ?? null;
  const messages = session?.messages ?? NO_MESSAGES;
  const activePersona = getPersona(session?.personaId ?? activePersonaId);

  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [scrolledDown, setScrolledDown] = useState(false);
  const [inlineQuiz, setInlineQuiz] = useState<InlineQuizState | null>(null);
  const [reviewQuiz, setReviewQuiz] = useState<QuizSession | null>(null);
  const [personaOpen, setPersonaOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const extractAbortRef = useRef<AbortController | null>(null);
  const personaMenuRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pendingHandledRef = useRef<string | null>(null);
  const atBottomRef = useRef(true);

  const onScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight;
    atBottomRef.current = distance < 120;
    setShowJump(distance >= 120);
    setScrolledDown(element.scrollTop > 8);
  };

  const jumpToLatest = () => {
    atBottomRef.current = true;
    setShowJump(false);
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  useEffect(() => {
    if (!atBottomRef.current) return;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, streamingText, isLoading, error]);

  useEffect(() => {
    atBottomRef.current = true;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [activeId]);

  useEffect(() => {
    return () => {
      extractAbortRef.current?.abort();
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!personaOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        personaMenuRef.current &&
        !personaMenuRef.current.contains(event.target as Node)
      ) {
        setPersonaOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPersonaOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [personaOpen]);

  const lock = () => {
    clearAuth();
    router.replace("/unlock");
  };

  const copyMessage = async (message: Message) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === message.id ? null : current));
      }, 1500);
    } catch {
      /* clipboard ไม่พร้อมใช้งาน */
    }
  };

  const runCompletion = useCallback(
    async (
      sessionId: string,
      history: Message[],
      prompt: string,
      personaId: PersonaId,
    ) => {
      const password = getPassword();
      if (!password) {
        router.replace("/unlock");
        return;
      }

      setIsLoading(true);
      setError(null);
      setStreamingText("");
      atBottomRef.current = true;

      const controller = new AbortController();
      abortRef.current = controller;
      let accumulated = "";
      let finalText = "";

      const historySlice = history.slice(-10);
      let lastPdfIndex = -1;
      historySlice.forEach((item, idx) => {
        if (
          item.role === "user" &&
          item.attachments?.some((att) => att.kind === "pdf" && att.text)
        ) {
          lastPdfIndex = idx;
        }
      });

      const payload = JSON.stringify({
        message: prompt,
        history: historySlice.map((item, idx) => ({
          role: item.role,
          parts: [{ text: messageWithFiles(item, idx === lastPdfIndex) }],
        })),
        password,
        personaId,
      });

      try {
        // กระแสจาก Gemini ขาดกลางทางได้ — ลองใหม่ 1 ครั้งอัตโนมัติก่อนแจ้ง error
        for (let attempt = 0; attempt < 2; attempt++) {
          accumulated = "";
          setStreamingText("");

          try {
            const response = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: payload,
              signal: controller.signal,
            });

            if (response.status === 401) {
              clearAuth();
              router.replace("/unlock");
              return;
            }

            if (!response.ok || !response.body) {
              let message = "ชิ! ระบบรวนนิดหน่อย ลองอีกครั้งนะยะ";
              try {
                const data = (await response.json()) as { error?: string };
                if (data.error) message = data.error;
              } catch {
                /* ไม่มี body แบบ JSON */
              }
              throw new Error(message);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              accumulated += decoder.decode(value, { stream: true });
              setStreamingText(accumulated);
            }

            accumulated += decoder.decode();
            finalText = accumulated.trim();

            if (!finalText) {
              throw new Error("ยูอิเงียบไปเลย ลองถามใหม่อีกทีนะยะ");
            }
            break;
          } catch (caught) {
            if (controller.signal.aborted) throw caught;
            if (attempt === 0) continue;
            throw caught;
          }
        }

        appendMessage(sessionId, "model", finalText);
      } catch (caught) {
        if (controller.signal.aborted) {
          if (accumulated.trim()) {
            appendMessage(
              sessionId,
              "model",
              `${accumulated.trim()}\n\n*(หยุดกลางคันตามคำขอ)*`,
            );
          }
        } else {
          setError(
            caught instanceof Error
              ? caught.message
              : "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ยะ!",
          );
        }
      } finally {
        abortRef.current = null;
        setIsLoading(false);
        setStreamingText("");
      }
    },
    [router],
  );

  const send = useCallback(
    (raw?: string) => {
      const text = (raw ?? draft).trim();
      const pending = attachments;
      if ((!text && pending.length === 0) || isLoading || extracting) return;

      setDraft("");
      setError(null);
      setAttachError(null);

      const history = messages;
      let sessionId = activeId;
      if (!sessionId) {
        sessionId = createSession(
          text || pending[0]?.name || "แชตใหม่",
          activePersona.id,
        );
      }

      if (
        session &&
        session.id === sessionId &&
        session.messages.length === 0 &&
        session.title === "แชตใหม่"
      ) {
        renameSession(sessionId, text || pending[0]?.name || "แชตใหม่");
      }

      appendMessage(
        sessionId,
        "user",
        text,
        pending.length > 0 ? pending : undefined,
      );
      if (pending.length > 0) setAttachments([]);
      recordQuestion();

      const block = attachmentBlock(pending);
      const prompt =
        [block, text].filter(Boolean).join("\n\n") ||
        "ช่วยดูไฟล์แนบนี้ให้หน่อย";

      void runCompletion(sessionId, history, prompt, activePersona.id);
    },
    [
      activeId,
      activePersona.id,
      attachments,
      draft,
      extracting,
      isLoading,
      messages,
      runCompletion,
      session,
    ],
  );

  const stop = () => {
    abortRef.current?.abort();
  };

  const retryLast = () => {
    if (!activeId || isLoading) return;
    const index = messages.map((item) => item.role).lastIndexOf("user");
    if (index < 0) return;

    const target = messages[index];
    const prompt =
      [attachmentBlock(target.attachments ?? []), target.text]
        .filter(Boolean)
        .join("\n\n") || "ช่วยดูไฟล์แนบนี้ให้หน่อย";

    void runCompletion(activeId, messages.slice(0, index), prompt, activePersona.id);
  };

  const regenerate = () => {
    if (!activeId || isLoading) return;

    removeTrailingModelMessages(activeId);

    const trimmed = [...messages];
    while (trimmed.length > 0 && trimmed[trimmed.length - 1].role === "model") {
      trimmed.pop();
    }

    const last = trimmed[trimmed.length - 1];
    if (!last || last.role !== "user") return;

    const prompt =
      [attachmentBlock(last.attachments ?? []), last.text]
        .filter(Boolean)
        .join("\n\n") || "ช่วยดูไฟล์แนบนี้ให้หน่อย";

    void runCompletion(activeId, trimmed.slice(0, -1), prompt, activePersona.id);
  };

  const handlePickFile = async (file: File) => {
    if (extracting || isLoading) return;
    setAttachError(null);

    if (attachments.length >= 3) {
      setAttachError("แนบพร้อมกันได้สูงสุด 3 ไฟล์ต่อข้อความนะยะ");
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setAttachError("ตอนนี้ยูอิรับเฉพาะไฟล์ PDF ก่อนนะยะ");
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setAttachError("ไฟล์ใหญ่เกิน 4MB ยะ! ย่อไฟล์ก่อนแล้วค่อยแนบมาใหม่");
      return;
    }

    const password = getPassword();
    if (!password) {
      router.replace("/unlock");
      return;
    }

    setExtracting(true);
    const controller = new AbortController();
    extractAbortRef.current?.abort();
    extractAbortRef.current = controller;

    try {
      const dataForm = new FormData();
      dataForm.append("password", password);
      dataForm.append("file", file);

      const res = await fetch("/api/extract", {
        method: "POST",
        body: dataForm,
        signal: controller.signal,
      });

      if (res.status === 401) {
        clearAuth();
        router.replace("/unlock");
        return;
      }

      if (!res.ok) {
        let msg = "อ่านไฟล์ PDF ไม่สำเร็จ ลองใหม่อีกทีนะยะ";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) msg = errJson.error;
        } catch {
          /* ไม่มี JSON body */
        }
        throw new Error(msg);
      }

      const result = (await res.json()) as {
        name?: string;
        size?: number;
        pages?: number;
        text?: string;
        truncated?: boolean;
      };

      if (typeof result.text !== "string" || result.text.trim().length === 0) {
        throw new Error("อ่านข้อความจากไฟล์นี้ไม่ได้เลยยะ");
      }

      const newAtt: Attachment = {
        id: uid(),
        kind: "pdf",
        name: result.name || file.name,
        size: typeof result.size === "number" ? result.size : file.size,
        ...(typeof result.pages === "number" ? { pages: result.pages } : {}),
        text: result.text,
        ...(result.truncated ? { truncated: true } : {}),
      };

      setAttachments((curr) => [...curr, newAtt]);
    } catch (err) {
      if (controller.signal.aborted) return;
      setAttachError(
        err instanceof Error ? err.message : "อ่านไฟล์ PDF ไม่สำเร็จยะ",
      );
    } finally {
      if (extractAbortRef.current === controller) {
        extractAbortRef.current = null;
      }
      setExtracting(false);
    }
  };

  const openQuiz = useCallback(
    (topic?: string, source?: string, sourceMessageId?: string) => {
      setInlineQuiz({
        key: crypto.randomUUID(),
        seedTopic: topic ?? session?.title ?? "",
        seedSource: source ? source.slice(0, 6000) : "",
        sourceMessageId: sourceMessageId ?? null,
        personaId: activePersona.id,
        sessionId: session?.id ?? null,
      });
    },
    [activePersona.id, session],
  );

  // เปิด Quiz ค้างไว้จากหน้าย้อนหลัง: ถ้ามีคำตอบต้นทางรออยู่ ให้กางการ์ดใต้คำตอบนั้นเลย
  useEffect(() => {
    if (!session || inlineQuiz) return;

    let pendingId: string | null = null;
    try {
      pendingId = window.sessionStorage.getItem("yui:pending-quiz-source");
    } catch {
      return;
    }
    if (!pendingId || pendingHandledRef.current === pendingId) return;

    const msg = session.messages.find((item) => item.id === pendingId);
    if (!msg) return;

    pendingHandledRef.current = pendingId;
    try {
      window.sessionStorage.removeItem("yui:pending-quiz-source");
    } catch {
      /* ignore */
    }
    const frame = requestAnimationFrame(() => {
      openQuiz(session.title, msg.text, msg.id);
    });
    return () => cancelAnimationFrame(frame);
  }, [session, inlineQuiz, openQuiz]);

  const handleSelectPersona = (id: PersonaId) => {
    setPersonaOpen(false);
    if (id === activePersona.id) return;

    selectPersona(id);
    setInlineQuiz(null);
    setDraft("");
    setAttachments([]);
    setAttachError(null);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <header className="relative z-20 flex items-center gap-2.5 px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={openNav}
          aria-label="เปิดเมนู"
          className="rounded-xl p-2 text-foreground/60 transition hover:bg-foreground/[0.06] hover:text-foreground lg:hidden"
        >
          <Menu size={18} />
        </button>

        <div ref={personaMenuRef} className="relative min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setPersonaOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={personaOpen}
            aria-label={`ผู้สอนปัจจุบัน ${activePersona.name} — เปลี่ยนผู้สอน`}
            className={cn(
              "flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 transition",
              personaOpen
                ? "border-foreground/15 bg-foreground/[0.06]"
                : "border-transparent bg-transparent hover:bg-foreground/[0.04]",
            )}
          >
            <PersonaAvatar personaId={activePersona.id} size={28} />
            <span className="text-[12.5px] font-medium leading-none text-foreground">
              {activePersona.name}
            </span>
            <ChevronDown
              size={14}
              className={cn(
                "text-foreground/50 transition",
                personaOpen && "rotate-180",
              )}
            />
          </button>

          {personaOpen ? (
            <div
              role="menu"
              aria-label="เลือกผู้สอน"
              className="animate-fade-up absolute left-0 top-[calc(100%+8px)] z-50 w-[300px] max-w-[calc(100vw-2rem)] origin-top-left rounded-3xl border border-foreground/15 bg-[var(--panel-solid)] p-2 [box-shadow:var(--panel-shadow)] sm:origin-top-left"
            >
              <div className="space-y-2">
                {PERSONAS.map((persona) => {
                  const selected = persona.id === activePersona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => handleSelectPersona(persona.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition",
                        selected
                          ? "bg-pink-500/15"
                          : "hover:bg-foreground/[0.06]",
                      )}
                    >
                      <PersonaAvatar personaId={persona.id} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-foreground">
                          {persona.name}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-foreground/45">
                          {persona.description}
                        </span>
                      </span>
                      {selected ? (
                        <Check size={16} className="shrink-0 text-pink-300" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="hidden min-w-0 flex-1 sm:block">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-[13px] font-medium text-foreground">
              {session?.title ?? "แชตใหม่"}
            </h1>
            {session?.pinned ? (
              <Pin size={12} className="shrink-0 text-pink-300" />
            ) : null}
          </div>
        </div>
        <div className="flex-1 sm:hidden" />

        <button
          type="button"
          onClick={() => openQuiz()}
          className="flex items-center gap-1.5 rounded-full border border-pink-400/25 bg-pink-500/10 px-3 py-1.5 text-[11px] text-pink-100 transition hover:border-pink-400/45 hover:bg-pink-500/20 hover:text-foreground"
        >
          <GraduationCap size={14} />
          <span className="hidden sm:inline">Quiz</span>
        </button>

        <Link
          href="/history"
          className="flex items-center gap-1.5 rounded-full border border-foreground/[0.08] px-3 py-1.5 text-[11px] text-foreground/65 transition hover:border-pink-400/30 hover:bg-pink-500/10 hover:text-foreground"
        >
          <History size={14} />
          <span className="hidden sm:inline">ประวัติ</span>
        </Link>

        <button
          type="button"
          onClick={lock}
          aria-label="ล็อกและออกจากระบบ"
          title="ล็อก"
          className="rounded-full border border-foreground/[0.08] p-2 text-foreground/55 transition hover:border-pink-400/30 hover:bg-pink-500/10 hover:text-foreground"
        >
          <Lock size={14} />
        </button>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="scroll-thin h-full overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-8 sm:px-6 sm:pt-10">
          {messages.length === 0 && !isLoading ? (
            <EmptyState
              onPick={(text) => send(text)}
              onQuiz={() => openQuiz()}
              persona={activePersona}
            />
          ) : (
            <div className="space-y-6">
              {messages.map((message, index) => {
                if (message.role === "user") {
                  return (
                    <div key={message.id} className="flex justify-end">
                      <div className="flex max-w-[85%] flex-col items-end gap-1.5">
                        {message.attachments && message.attachments.length > 0 ? (
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {message.attachments.map((item) => (
                              <span
                                key={item.id}
                                className="glass flex max-w-full items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] text-foreground/80"
                                title={item.name}
                              >
                                <FileText
                                  size={13}
                                  className="shrink-0 text-pink-300"
                                />
                                <span className="min-w-0 truncate">
                                  {item.name}
                                </span>
                                {item.pages ? (
                                  <span className="shrink-0 text-[10px] text-foreground/40">
                                    {item.pages} หน้า
                                  </span>
                                ) : null}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {message.text ? (
                          <div className="liquid-glass-pink whitespace-pre-wrap rounded-3xl rounded-br-lg px-4 py-3 text-[14px] leading-relaxed text-foreground">
                            {message.text}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                }

                const isLast = index === messages.length - 1;
                const linkedQuiz = quizzes.find(
                  (item) => item.sourceMessageId === message.id,
                );

                return (
                  <div key={message.id} className="msg-row flex gap-3">
                    <PersonaAvatar personaId={activePersona.id} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <Markdown>
                        {normalizeChemicalFormulas(message.text)}
                      </Markdown>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {linkedQuiz ? (
                          <button
                            type="button"
                            onClick={() => setReviewQuiz(linkedQuiz)}
                            className="inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-foreground/[0.05] px-4 py-2 text-[12.5px] font-medium text-foreground/85 shadow-sm transition hover:border-pink-400/40 hover:bg-pink-500/10 hover:text-foreground"
                          >
                            <GraduationCap size={16} /> ดู Quiz (
                            {linkedQuiz.score ?? 0}/
                            {linkedQuiz.questions.length})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openQuiz(session?.title, message.text, message.id)
                            }
                            className="inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-foreground/[0.05] px-4 py-2 text-[12.5px] font-medium text-foreground/85 shadow-sm transition hover:border-pink-400/40 hover:bg-pink-500/10 hover:text-foreground"
                          >
                            <ClipboardCheck size={16} /> สร้างแบบทดสอบ
                          </button>
                        )}

                        <span className="msg-actions flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyMessage(message)}
                          aria-label={
                            copiedId === message.id ? "คัดลอกแล้ว" : "คัดลอก"
                          }
                          title={
                            copiedId === message.id ? "คัดลอกแล้ว" : "คัดลอก"
                          }
                          className="grid h-8 w-8 place-items-center rounded-full text-foreground/45 transition hover:bg-foreground/[0.06] hover:text-foreground"
                        >
                          {copiedId === message.id ? (
                            <Check size={15} />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>

                        {isLast && !isLoading ? (
                          <button
                            type="button"
                            onClick={regenerate}
                            aria-label="ตอบใหม่"
                            title="ตอบใหม่"
                            className="grid h-8 w-8 place-items-center rounded-full text-foreground/45 transition hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            <RefreshCw size={15} />
                          </button>
                        ) : null}
                        </span>
                      </div>

                      {inlineQuiz?.sourceMessageId === message.id ? (
                        <InlineQuiz
                          key={inlineQuiz.key}
                          seedTopic={inlineQuiz.seedTopic}
                          seedSource={inlineQuiz.seedSource}
                          sessionId={inlineQuiz.sessionId}
                          sourceMessageId={inlineQuiz.sourceMessageId}
                          personaId={inlineQuiz.personaId}
                          onClose={() => setInlineQuiz(null)}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}

              {isLoading ? (
                <div className="flex gap-3">
                  <PersonaAvatar personaId={activePersona.id} className="mt-0.5" />
                  <div className="min-w-0 flex-1 pt-1">
                    {streamingText ? (
                      <div className="caret">
                        <Markdown>{normalizeChemicalFormulas(streamingText)}</Markdown>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        {[0, 1, 2].map((index) => (
                          <span
                            key={index}
                            className="typing-dot h-1.5 w-1.5 rounded-full bg-pink-300"
                            style={{ animationDelay: `${index * 0.12}s` }}
                          />
                        ))}
                        <span className="ml-1 text-[11px] text-foreground/35">
                          {activePersona.name}กำลังคิด...{" "}
                          {activePersona.id === "aria"
                            ? "ฟังทันนะคะ~"
                            : "ฟังทันนะยะ"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4">
                  <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-rose-100">
                    <ShieldAlert size={16} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={retryLast}
                      className="rounded-full bg-rose-500/20 px-3 py-1.5 text-[11.5px] text-rose-50 transition hover:bg-rose-500/30"
                    >
                      ลองอีกครั้ง
                    </button>
                    <button
                      type="button"
                      onClick={() => setError(null)}
                      className="rounded-full px-3 py-1.5 text-[11.5px] text-foreground/50 transition hover:text-foreground"
                    >
                      ปิด
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {inlineQuiz &&
          !inlineQuiz.sourceMessageId &&
          inlineQuiz.sessionId === (session?.id ?? null) ? (
            <div className="mt-6">
              <InlineQuiz
                key={inlineQuiz.key}
                seedTopic={inlineQuiz.seedTopic}
                seedSource={inlineQuiz.seedSource}
                sessionId={inlineQuiz.sessionId}
                sourceMessageId={inlineQuiz.sourceMessageId}
                personaId={inlineQuiz.personaId}
                onClose={() => setInlineQuiz(null)}
              />
            </div>
          ) : null}
        </div>
        <div ref={bottomRef} className="h-px w-full" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-background"
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-background to-transparent transition-opacity duration-200",
          scrolledDown ? "opacity-100" : "opacity-0",
        )}
      />
      </div>

      {showJump ? (
        <button
          type="button"
          onClick={jumpToLatest}
          className={cn(
            "glass absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-foreground/75 transition hover:text-foreground",
          )}
        >
          <ArrowDown size={12} /> ล่าสุด
        </button>
      ) : null}

      <div className="relative z-20 bg-gradient-to-t from-background via-background/85 to-transparent px-4 pb-4 pt-3 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={() => send()}
            onStop={stop}
            loading={isLoading}
            attachments={attachments}
            extracting={extracting}
            attachError={attachError}
            onPickFile={(file) => void handlePickFile(file)}
            onRemoveAttachment={(id) =>
              setAttachments((curr) => curr.filter((item) => item.id !== id))
            }
            onQuiz={() => openQuiz()}
            placeholder={activePersona.composerPlaceholder}
            disclaimer={
              activePersona.id === "aria"
                ? "คำตอบอาจคลาดเคลื่อน เช็กสิ่งสำคัญด้วยกันนะคะ~"
                : undefined
            }
          />
        </div>
      </div>

      <QuizReviewDialog
        quiz={reviewQuiz}
        onClose={() => setReviewQuiz(null)}
        onNewSet={
          reviewQuiz?.sourceMessageId
            ? () => {
                const sourceId = reviewQuiz.sourceMessageId;
                const msg = session?.messages.find(
                  (item) => item.id === sourceId,
                );
                setReviewQuiz(null);
                if (msg) {
                  openQuiz(session?.title, msg.text, msg.id);
                }
              }
            : undefined
        }
      />
    </div>
  );
}
