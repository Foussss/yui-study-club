"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils/cn";

function subscribeToTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getThemeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "light"
    ? "light"
    : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

type ThemeToggleProps = {
  variant?: "row" | "icon";
  className?: string;
};

/** ปุ่มสลับธีม มืด/ขาว — variant "row" สำหรับ Sidebar, "icon" สำหรับหน้าใส่รหัสผ่าน */
export function ThemeToggle({
  variant = "row",
  className,
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const toggle = () => {
    applyTheme(theme === "dark" ? "light" : "dark");
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "สลับเป็นธีมขาว" : "สลับเป็นธีมมืด"}
        title={theme === "dark" ? "สลับเป็นธีมขาว" : "สลับเป็นธีมมืด"}
        className={cn(
          "rounded-full border border-foreground/10 bg-foreground/[0.04] p-2 text-foreground/60 backdrop-blur transition hover:bg-foreground/[0.08] hover:text-foreground",
          className,
        )}
      >
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "สลับเป็นธีมขาว" : "สลับเป็นธีมมืด"}
      className={cn(
        "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] text-foreground/60 transition hover:bg-foreground/[0.05] hover:text-foreground",
        className,
      )}
    >
      {theme === "dark" ? <Moon size={13} /> : <Sun size={13} />}
      <span>{theme === "dark" ? "ธีมมืด" : "ธีมขาว"}</span>
      <span className="ml-auto text-[10px] text-foreground/35">
        {theme === "dark" ? "มืด" : "สว่าง"}
      </span>
    </button>
  );
}
