/**
 * รายชื่อโมเดลสำรอง เรียงจากที่อยากใช้ก่อน
 * แก้ที่ไฟล์นี้ที่เดียว — ใช้ร่วมกันทั้ง /api/chat และ /api/quiz
 */
export const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-4-hydrogen",
];

/** อนุญาตให้ client เลือกโมเดลได้เฉพาะชื่อที่อยู่ในลำดับสำรองเท่านั้น */
export function isAllowedModel(name: unknown): name is string {
  return typeof name === "string" && MODELS.includes(name);
}
