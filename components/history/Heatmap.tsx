"use client";

import type { DayUsage } from "@/lib/types";
import { buildHeatmap, formatDayLabel } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

const LEVELS = [
  "bg-foreground/[0.05]",
  "bg-pink-500/25",
  "bg-pink-500/45",
  "bg-pink-500/70",
  "bg-pink-400",
];

function levelClass(count: number): string {
  if (count <= 0) return LEVELS[0];
  if (count < 2) return LEVELS[1];
  if (count < 4) return LEVELS[2];
  if (count < 7) return LEVELS[3];
  return LEVELS[4];
}

export function Heatmap({
  days,
  todayKey,
}: {
  days: DayUsage[];
  todayKey: string;
}) {
  const weeks = buildHeatmap(days, todayKey, 12);
  const total = weeks.flat().reduce((sum, cell) => sum + cell.count, 0);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-hand text-[17px] font-normal text-foreground">
            ความสม่ำเสมอในการเรียน
          </h3>
          <p className="mt-0.5 text-[11px] text-foreground/40">
            12 สัปดาห์ล่าสุด · รวม {total} คำถาม
          </p>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-foreground/30">
          น้อย
          {LEVELS.map((level) => (
            <span
              key={level}
              className={cn("h-2.5 w-2.5 rounded-[3px]", level)}
            />
          ))}
          มาก
        </div>
      </div>

      <div
        role="img"
        aria-label={`Heatmap การใช้งาน 12 สัปดาห์ รวม ${total} คำถาม`}
        className="scroll-thin mt-4 flex gap-1 overflow-x-auto pb-1"
      >
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-1">
            {week.map((cell) => (
              <span
                key={cell.date}
                title={
                  cell.future
                    ? formatDayLabel(cell.date)
                    : `${formatDayLabel(cell.date)} · ${cell.count} คำถาม`
                }
                aria-label={`${formatDayLabel(cell.date)} จำนวน ${cell.count} คำถาม`}
                className={cn(
                  "h-[13px] w-[13px] rounded-[3px] transition",
                  cell.future ? "bg-foreground/[0.02]" : levelClass(cell.count),
                  !cell.future && cell.count > 0 && "hover:ring-1 hover:ring-pink-200/60",
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
