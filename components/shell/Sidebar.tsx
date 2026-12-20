"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronRight,
  History,
  Lock,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteSession,
  renameSession,
  setActiveSession,
  togglePin,
  useStudyStore,
} from "@/lib/store/sessions";
import type { Session } from "@/lib/types";
import { clearAuth } from "@/lib/auth";
import { formatTime, groupSessionsByDate } from "@/lib/utils/date";import { cn } from "@/lib/utils/cn";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PersonaAvatar, YuiAvatar } from "@/components/ui/YuiAvatar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { getPersona } from "@/lib/personas";

type SidebarProps = {
  onNavigate?: () => void;
};

export function Sidebar({ onNavigate }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { sessions, activeId, days, todayKey } = useStudyStore();

  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (session) =>
        session.title.toLowerCase().includes(q) ||
        getPersona(session.personaId).name.toLowerCase().includes(q) ||
        session.messages.some((message) =>
          message.text.toLowerCase().includes(q),
        ),
    );
  }, [sessions, query]);

  const pinned = filtered.filter((session) => session.pinned);
  const groups = groupSessionsByDate(
    filtered.filter((session) => !session.pinned),
    todayKey,
  );

  const todayCount =
    days.find((day) => day.date === todayKey)?.questions ?? 0;

  const goChat = () => {
    onNavigate?.();
    if (pathname !== "/") router.push("/");
  };

  const newChat = () => {
    setActiveSession(null);
    goChat();
  };

  const select = (id: string) => {
    setActiveSession(id);
    goChat();
  };

  const lock = () => {
    clearAuth();
    router.replace("/unlock");
  };

  const startEdit = (session: Session) => {
    setEditingId(session.id);
    setDraft(session.title);
  };

  const commitEdit = () => {
    if (editingId) renameSession(editingId, draft);
    setEditingId(null);
    setDraft("");
  };

  const renderRow = (session: Session) => (
    <SessionRow
      key={session.id}
      session={session}
      active={pathname === "/" && session.id === activeId}
      editing={session.id === editingId}
      draft={draft}
      onDraft={setDraft}
      onSelect={() => select(session.id)}
      onPin={() => togglePin(session.id)}
      onEdit={() => startEdit(session)}
      onCommit={commitEdit}
      onCancel={() => setEditingId(null)}
      onDelete={() => setConfirmId(session.id)}
    />
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pb-3 pt-5">
        <Link
          href="/"
          onClick={() => setActiveSession(null)}
          className="flex min-w-0 items-center gap-2.5"
        >
          <YuiAvatar
            size={36}
            shapeClassName="rounded-2xl"
            className="[box-shadow:0_0_20px_var(--avatar-glow)]"
          />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold leading-tight text-foreground">
              Yui Study Club
            </span>
            <span className="block text-[10px] leading-tight text-foreground/40">
              ชมรมติวส่วนตัว
            </span>
          </span>
        </Link>
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={newChat}
          className="glass flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-[13px] font-medium text-foreground transition hover:bg-pink-500/20"
        >
          <Plus size={16} />
          แชตใหม่
        </button>
      </div>

      <div className="mt-3 px-3">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground/35"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาประวัติ..."
            className="w-full rounded-xl border border-foreground/[0.07] bg-foreground/[0.03] py-2 pl-8 pr-8 text-[12px] text-foreground placeholder-foreground/30 outline-none transition focus:border-pink-400/45 focus:bg-foreground/[0.05]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="ล้างคำค้นหา"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-foreground/40 transition hover:text-foreground"
            >
              <X size={12} />
            </button>
          ) : null}
        </div>
      </div>

      <nav className="scroll-thin mt-3 flex-1 overflow-y-auto px-2 pb-3">
        {pinned.length > 0 ? (
          <section className="mb-3">
            <p className="flex items-center gap-1.5 px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-foreground/30">
              <Pin size={10} /> ปักหมุด
            </p>
            <div className="space-y-0.5">{pinned.map(renderRow)}</div>
          </section>
        ) : null}

        {groups.map((group) => (
          <section key={group.label} className="mb-3">
            <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-foreground/30">
              {group.label}
            </p>
            <div className="space-y-0.5">{group.items.map(renderRow)}</div>
          </section>
        ))}

        {sessions.length === 0 ? (
          <div className="mx-1 mt-6 rounded-2xl border border-dashed border-foreground/10 p-4 text-center">
            <Sparkles size={18} className="mx-auto mb-2 text-pink-300/70" />
            <p className="text-[12px] leading-relaxed text-foreground/50">
              ยังไม่มีประวัติ
              <br />
              เริ่มถามยูอิสักข้อสิยะ
            </p>
          </div>
        ) : null}

        {sessions.length > 0 && filtered.length === 0 ? (
          <p className="px-2 py-6 text-center text-[12px] text-foreground/40">
            ไม่เจอแชตที่ค้นหา
          </p>
        ) : null}
      </nav>

      <div className="space-y-2 border-t border-foreground/[0.06] p-3">
        <div className="rounded-2xl border border-foreground/[0.06] bg-foreground/[0.03] p-3">
          <div className="flex items-center justify-between text-[11px] text-foreground/50">
            <span>วันนี้</span>
            <span className="font-medium text-foreground/80">
              {todayCount} คำถาม
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-400 transition-all duration-500"
              style={{ width: `${Math.min(100, (todayCount / 20) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-foreground/35">
            เป่าเบา ๆ 20 ข้อ/วัน — ทำได้แค่ไหนก็ดีแล้วนะ
          </p>
        </div>

        <Link
          href="/history"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] transition",
            pathname === "/history"
              ? "bg-pink-500/15 text-foreground"
              : "text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground",
          )}
        >
          <History size={14} />
          <span className="flex-1">ประวัติการใช้งาน</span>
          <ChevronRight size={13} className="text-foreground/30" />
        </Link>

        <ThemeToggle />

        <button
          type="button"
          onClick={lock}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] text-foreground/60 transition hover:bg-foreground/[0.05] hover:text-foreground"
        >
          <Lock size={14} />
          ออกจากระบบ
        </button>
      </div>

      <ConfirmDialog
        open={confirmId !== null}
        title="ลบแชตนี้?"
        description="ข้อความทั้งหมดในแชตนี้จะหายไปและกู้คืนไม่ได้นะยะ"
        confirmLabel="ลบเลย"
        tone="danger"
        onClose={() => setConfirmId(null)}
        onConfirm={() => {
          if (confirmId) deleteSession(confirmId);
          setConfirmId(null);
        }}
      />
    </div>
  );
}

type SessionRowProps = {
  session: Session;
  active: boolean;
  editing: boolean;
  draft: string;
  onDraft: (value: string) => void;
  onSelect: () => void;
  onPin: () => void;
  onEdit: () => void;
  onCommit: () => void;
  onCancel: () => void;
  onDelete: () => void;
};

function SessionRow({
  session,
  active,
  editing,
  draft,
  onDraft,
  onSelect,
  onPin,
  onEdit,
  onCommit,
  onCancel,
  onDelete,
}: SessionRowProps) {
  const persona = getPersona(session.personaId);

  if (editing) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onCommit();
        }}
        className="rounded-xl border border-pink-400/40 bg-pink-500/10 px-2 py-1.5"
      >
        <input
          autoFocus
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onBlur={onCommit}
          onKeyDown={(event) => {
            if (event.key === "Escape") onCancel();
          }}
          className="w-full bg-transparent text-[12px] text-foreground outline-none"
        />
      </form>
    );
  }

  return (
    <div
      className={cn(
        "session-row flex items-center gap-1 rounded-xl px-1 transition",
        active
          ? "bg-pink-500/15 text-foreground"
          : "text-foreground/70 hover:bg-foreground/[0.05] hover:text-foreground",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 py-2 text-left"
      >
        {session.pinned ? (
          <Pin size={12} className="shrink-0 text-pink-300" />
        ) : (
          <MessageSquare size={12} className="shrink-0 text-foreground/30" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] leading-tight">
            {session.title}
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-[10px] leading-tight text-foreground/35">
            <PersonaAvatar personaId={persona.id} size={14} />
            <span className="truncate">
              {formatTime(session.updatedAt)} · {session.messages.length}{" "}
              ข้อความ · {persona.name}
            </span>
          </span>
        </span>
      </button>

      <div className="row-actions flex shrink-0 items-center">
        <button
          type="button"
          onClick={onPin}
          aria-label={session.pinned ? "เลิกปักหมุด" : "ปักหมุด"}
          title={session.pinned ? "เลิกปักหมุด" : "ปักหมุด"}
          className="rounded-md p-1 text-foreground/40 transition hover:bg-foreground/10 hover:text-pink-300"
        >
          {session.pinned ? <PinOff size={12} /> : <Pin size={12} />}
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-label="เปลี่ยนชื่อแชต"
          title="เปลี่ยนชื่อ"
          className="rounded-md p-1 text-foreground/40 transition hover:bg-foreground/10 hover:text-foreground"
        >
          <Pencil size={12} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="ลบแชต"
          title="ลบแชต"
          className="rounded-md p-1 text-foreground/40 transition hover:bg-foreground/10 hover:text-rose-300"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}
