import type { DayUsage, Session } from "@/lib/types";

const THAI_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** คีย์วันที่ตามเวลาท้องถิ่น (ไม่ใช่วันที่ UTC) */
export function dayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

export function formatDayLabel(key: string): string {
  const [, month, day] = key.split("-").map(Number);
  return `${day} ${THAI_MONTHS[month - 1]}`;
}

export function formatFullDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getDate()} ${THAI_MONTHS[date.getMonth()]} ${String(
    date.getHours(),
  ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")} น.`;
}

export type SessionGroup = {
  label: string;
  items: Session[];
};

/** จัดกลุ่มประวัติแบบ ChatGPT: วันนี้ / เมื่อวาน / 7 วันล่าสุด / เก่ากว่า */
export function groupSessionsByDate(
  sessions: Session[],
  todayKey: string,
): SessionGroup[] {
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);

  if (!todayKey) return [{ label: "แชต", items: sorted }];

  const groups: SessionGroup[] = [
    { label: "วันนี้", items: [] },
    { label: "เมื่อวาน", items: [] },
    { label: "7 วันล่าสุด", items: [] },
    { label: "เก่ากว่า", items: [] },
  ];

  const today = parseDayKey(todayKey).getTime();

  for (const session of sorted) {
    const diff = Math.round(
      (today - startOfDay(new Date(session.updatedAt)).getTime()) / 86_400_000,
    );
    const index = diff <= 0 ? 0 : diff === 1 ? 1 : diff < 7 ? 2 : 3;
    groups[index].items.push(session);
  }

  return groups.filter((group) => group.items.length > 0);
}

export function parseDayKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** นับวันที่เรียนติดต่อกัน (ยอมให้ streak เริ่มจากเมื่อวานได้) */
export function computeStreak(days: DayUsage[], todayKey: string): number {
  if (!todayKey) return 0;

  const active = new Set(
    days.filter((day) => day.questions > 0).map((day) => day.date),
  );

  let streak = 0;
  const cursor = parseDayKey(todayKey);
  if (!active.has(todayKey)) cursor.setDate(cursor.getDate() - 1);

  while (active.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export type HeatCell = {
  date: string;
  count: number;
  future: boolean;
};

/** ตาราง heatmap แนวตั้ง 7 วัน × N สัปดาห์ (คอลัมน์ = สัปดาห์) */
export function buildHeatmap(
  days: DayUsage[],
  todayKey: string,
  weeks = 12,
): HeatCell[][] {
  if (!todayKey) return [];

  const counts = new Map(days.map((day) => [day.date, day.questions]));
  const today = parseDayKey(todayKey);

  const start = new Date(today);
  start.setDate(start.getDate() - today.getDay() - (weeks - 1) * 7);

  const grid: HeatCell[][] = [];

  for (let week = 0; week < weeks; week += 1) {
    const column: HeatCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + week * 7 + day);
      const key = dayKey(date);
      column.push({
        date: key,
        count: counts.get(key) ?? 0,
        future: key > todayKey,
      });
    }
    grid.push(column);
  }

  return grid;
}
