import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  accent?: boolean;
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
}: StatCardProps) {
  return (
    <div
      className={
        accent
          ? "glass rounded-3xl p-4"
          : "rounded-3xl border border-foreground/[0.07] bg-foreground/[0.025] p-4"
      }
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-foreground/50">{label}</span>
        <span className="grid h-7 w-7 place-items-center rounded-xl border border-pink-400/20 bg-pink-500/10 text-pink-200">
          <Icon size={13} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold leading-none text-foreground">
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-[10.5px] text-foreground/35">{hint}</p>
      ) : null}
    </div>
  );
}
