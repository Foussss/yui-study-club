"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { isUnlocked } from "@/lib/auth";
import { Sidebar } from "@/components/shell/Sidebar";
import { ShellContext } from "@/components/shell/shell-context";

const subscribeAuth = () => () => {};
const getAuthSnapshot = () => isUnlocked();
const getAuthServerSnapshot = () => false;

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const unlocked = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot,
  );
  const [navOpen, setNavOpen] = useState(false);

  const openNav = useCallback(() => setNavOpen(true), []);
  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    if (!unlocked) router.replace("/unlock");
  }, [router, unlocked]);

  useEffect(() => {
    if (!navOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [navOpen]);

  return (
    <ShellContext.Provider value={{ openNav }}>
      <div
        aria-hidden={!unlocked}
        className="relative flex h-dvh overflow-hidden bg-background text-foreground"
      >
        <aside className="relative z-20 hidden w-[272px] shrink-0 border-r border-foreground/[0.06] bg-foreground/[0.04] lg:block">
          <Sidebar />
        </aside>

        {navOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="ปิดเมนู"
              onClick={closeNav}
              className="absolute inset-0 bg-[var(--scrim)] backdrop-blur-sm"
            />
            <div className="animate-slide-in absolute inset-y-0 left-0 w-[292px] border-r border-foreground/[0.08] bg-[var(--panel-solid)] backdrop-blur-2xl">
              <button
                type="button"
                onClick={closeNav}
                aria-label="ปิดเมนู"
                className="absolute right-3 top-4 z-10 rounded-full p-2 text-foreground/50 transition hover:bg-foreground/10 hover:text-foreground"
              >
                <X size={18} />
              </button>
              <Sidebar onNavigate={closeNav} />
            </div>
          </div>
        ) : null}

        <main className="relative z-10 flex min-w-0 flex-1 flex-col">
          {children}
        </main>
      </div>

      {!unlocked ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-pink-400/25 border-t-pink-400" />
          <span className="sr-only">กำลังโหลด...</span>
        </div>
      ) : null}
    </ShellContext.Provider>
  );
}
