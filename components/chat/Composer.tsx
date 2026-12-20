"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileText,
  GraduationCap,
  Loader2,
  Paperclip,
  ShieldCheck,
  Square,
  X,
} from "lucide-react";
import type { Attachment } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  loading: boolean;
  attachments: Attachment[];
  extracting: boolean;
  attachError: string | null;
  onPickFile: (file: File) => void;
  onRemoveAttachment: (id: string) => void;
  onQuiz?: () => void;
  placeholder?: string;
  disclaimer?: string;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  loading,
  attachments,
  extracting,
  attachError,
  onPickFile,
  onRemoveAttachment,
  onQuiz,
  placeholder = "ถามยูอิได้เลย ไม่ต้องเกรงใจ...",
  disclaimer = "คำตอบอาจคลาดเคลื่อน เช็กสิ่งสำคัญด้วยกันนะยะ",
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
  }, [value]);

  const busy = loading || extracting;
  const canSend = !busy && (value.trim().length > 0 || attachments.length > 0);

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!dragging) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) onPickFile(file);
        }}
        className={cn(
          "composer glass rounded-[26px] px-3 py-1.5 transition",
          dragging && "border-pink-400/60 bg-pink-500/10",
        )}
      >
        {attachments.length > 0 || extracting ? (
          <div className="flex flex-wrap gap-1.5 px-1 pb-0.5 pt-1">
            {attachments.map((item) => (
              <span
                key={item.id}
                className="flex max-w-full items-center gap-1.5 rounded-xl border border-pink-400/25 bg-pink-500/10 py-1 pl-2 pr-1 text-[11px] text-pink-50"
              >
                <FileText size={12} className="shrink-0 text-pink-200" />
                <span className="min-w-0 truncate">{item.name}</span>
                <span className="shrink-0 text-[10px] text-pink-200/60">
                  {item.pages ? `${item.pages} หน้า` : formatSize(item.size)}
                  {item.truncated ? " · ตัดบางส่วน" : ""}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(item.id)}
                  aria-label={`เอาไฟล์ ${item.name} ออก`}
                  className="rounded-full p-0.5 text-pink-200/60 transition hover:bg-foreground/10 hover:text-foreground"
                >
                  <X size={12} />
                </button>
              </span>
            ))}

            {extracting ? (
              <span className="flex items-center gap-1.5 rounded-xl border border-foreground/10 bg-foreground/[0.04] px-2 py-1 text-[11px] text-foreground/60">
                <Loader2 size={12} className="animate-spin" />
                กำลังอ่าน PDF...
              </span>
            ) : null}
          </div>
        ) : null}

        {attachError ? (
          <p
            role="alert"
            className="mx-1 mb-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-rose-100"
          >
            {attachError}
          </p>
        ) : null}

        <div className="flex items-end gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onPickFile(file);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            title="แนบไฟล์ PDF (ไม่เกิน 4MB)"
            aria-label="แนบไฟล์ PDF"
            className="mb-0.5 rounded-full p-1.5 text-foreground/45 transition hover:bg-foreground/[0.06] hover:text-pink-100 disabled:cursor-not-allowed disabled:text-foreground/20"
          >
            <Paperclip size={17} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (canSend) onSend();
              }
            }}
            placeholder={placeholder}
            className="max-h-[168px] flex-1 resize-none bg-transparent px-1 py-1.5 text-[14px] leading-relaxed text-foreground placeholder-foreground/35 outline-none"
          />

          {loading ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="หยุดคำตอบ"
              title="หยุด"
              className="mb-0.5 grid h-8 w-8 place-items-center rounded-full border border-pink-400/30 bg-pink-500/15 text-pink-100 transition hover:bg-pink-500/25"
            >
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="ส่งข้อความ"
              className="mb-0.5 grid h-8 w-8 place-items-center rounded-full bg-gradient-to-tr from-pink-600 to-pink-400 text-white shadow-[0_4px_18px_var(--composer-glow)] transition hover:from-pink-500 hover:to-pink-300 disabled:from-foreground/10 disabled:to-foreground/10 disabled:text-foreground/25 disabled:shadow-none"
            >
              {extracting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <ArrowUp size={16} />
              )}
            </button>
          )}
        </div>

      </form>

      <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[10.5px] text-foreground/35">
        <span className="flex min-w-0 items-center gap-1.5">
          <ShieldCheck size={12} className="shrink-0" />
          <span className="truncate">{disclaimer}</span>
        </span>
        {onQuiz ? (
          <button
            type="button"
            onClick={onQuiz}
            disabled={busy}
            className="hidden shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 transition hover:bg-foreground/[0.06] hover:text-pink-100 disabled:opacity-40 sm:flex"
          >
            <GraduationCap size={12} />
            Quiz
          </button>
        ) : null}
      </div>
    </div>
  );
}
