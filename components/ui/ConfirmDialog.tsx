"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  tone = "default",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
      <button
        type="button"
        aria-label="ปิดหน้าต่างยืนยัน"
        className="absolute inset-0 cursor-default bg-[var(--scrim)] backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="glass-strong animate-fade-up relative w-full max-w-sm rounded-3xl p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิด"
          className="absolute right-3 top-3 rounded-full p-1.5 text-foreground/45 transition hover:bg-foreground/10 hover:text-foreground"
        >
          <X size={16} />
        </button>

        <h2 className="pr-6 text-base font-semibold text-foreground">{title}</h2>
        {description ? (
          <p className="mt-2 text-[13px] leading-relaxed text-foreground/60">
            {description}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-foreground/10 px-4 py-2 text-[13px] text-foreground/70 transition hover:bg-foreground/[0.06] hover:text-foreground"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              "rounded-full px-4 py-2 text-[13px] font-medium text-white transition",
              tone === "danger"
                ? "bg-rose-600 hover:bg-rose-500"
                : "bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400",
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
