"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, History, Loader2, Lock, ShieldCheck } from "lucide-react";
import { isUnlocked, saveAuth } from "@/lib/auth";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { YuiAvatar } from "@/components/ui/YuiAvatar";

const FEATURES = [
  { icon: BookOpen, label: "อธิบายทีละขั้น" },
  { icon: ShieldCheck, label: "สมการสวย ๆ" },
  { icon: History, label: "เก็บประวัติการเรียน" },
];

export default function UnlockPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (isUnlocked()) router.replace("/");
  }, [router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || checking) return;

    setChecking(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, checkOnly: true }),
      });
      const data = (await response.json()) as {
        authorized?: boolean;
        error?: string;
      };

      if (response.ok && data.authorized) {
        saveAuth(password);
        router.replace("/");
      } else {
        setError(data.error || "รหัสผ่านไม่ถูกต้องยะ!");
      }
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ยะ!");
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-5 py-10">
      <ThemeToggle variant="icon" className="absolute right-4 top-4 z-20" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-6 text-center">
          <YuiAvatar
            size={56}
            shapeClassName="rounded-2xl"
            className="mx-auto shadow-[0_0_28px_rgba(236,72,153,0.5)]"
          />
          <h1 className="mt-4 text-xl font-semibold text-foreground">
            Yui Study Club
          </h1>
          <p className="mt-1 text-[12px] font-light text-foreground/50">
            ชมรมติวส่วนตัวของยูอิ — เข้าได้เฉพาะคนที่มีกุญแจ
          </p>
        </div>

        <div className="glass-strong rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2 text-[11px] text-pink-200/80">
            <Lock size={13} />
            <span>ใส่รหัสผ่านมาก่อนสิยะ ไม่งั้นฉันไม่ให้เข้าหรอก!</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="กรอกรหัสผ่าน..."
              autoFocus
              className="w-full rounded-2xl border border-pink-400/25 bg-foreground/[0.04] px-4 py-3 text-center text-sm text-foreground placeholder-foreground/30 outline-none transition focus:border-pink-400/70"
            />

            {error ? (
              <p className="text-center text-[11.5px] font-medium text-pink-300">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={checking || !password.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 to-pink-500 py-3 text-sm font-medium text-white shadow-[0_0_20px_rgba(236,72,153,0.35)] transition hover:from-pink-500 hover:to-pink-400 disabled:from-foreground/10 disabled:to-foreground/10 disabled:text-foreground/30 disabled:shadow-none"
            >
              {checking ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  กำลังตรวจสอบ...
                </>
              ) : (
                "ปลดล็อกเข้าชมรม"
              )}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-foreground/45">
            ไม่ต้องกังวลนะ — เข้าไปแล้วมีคนคอยอธิบายให้ทีละขั้น ฟังไม่ทันก็ถามใหม่ได้เลย
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-foreground/[0.06] pt-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.label}
                  className="flex flex-col items-center gap-1.5 text-center"
                >
                  <Icon size={14} className="text-pink-300/80" />
                  <span className="text-[9.5px] leading-tight text-foreground/40">
                    {feature.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 text-center text-[10.5px] text-foreground/30">
          ประวัติการเรียนถูกเก็บไว้ในเครื่องนี้เท่านั้น
        </p>
      </div>
    </main>
  );
}
