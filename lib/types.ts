import type { PersonaId } from "@/lib/personas";

export type MessageRole = "user" | "model";

export type Attachment = {
  id: string;
  kind: "image" | "pdf";
  name: string;
  size: number;
  /** จำนวนหน้าของ PDF (ถ้ามี) */
  pages?: number;
  /** ข้อความที่สกัดจากไฟล์ (ตัดความยาวแล้ว) ใช้เป็นบริบทให้โมเดล */
  text?: string;
  /** true = ข้อความถูกตัดเพราะยาวเกิน */
  truncated?: boolean;
};

export type Message = {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: number;
  attachments?: Attachment[];
};

export type Session = {
  id: string;
  /** ผู้สอนประจำแชตนี้ (กำหนดตอนสร้างแชต เปลี่ยนทีหลังไม่ได้) */
  personaId: PersonaId;
  title: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  messages: Message[];
};

/** จำนวนคำถามที่ถามในแต่ละวัน ใช้ทำ usage meter / heatmap */
export type DayUsage = {
  /** รูปแบบ YYYY-MM-DD ตามเวลาท้องถิ่น */
  date: string;
  questions: number;
};

export type QuizQuestion = {
  id: string;
  question: string;
  choices: string[];
  answerIndex: number;
  explanation?: string;
};

export type QuizSession = {
  id: string;
  /** แชตต้นทาง (ถ้าสร้างจากคำตอบของยูอิ) */
  sessionId: string | null;
  /** ข้อความคำตอบของยูอิที่เป็นต้นทางของ Quiz นี้ (1 Quiz ต่อ 1 คำตอบ) */
  sourceMessageId?: string;
  /** ผู้สอนตอนสร้าง Quiz นี้ (ใช้เลือกน้ำเสียงตอนชมผล/รีวิว) */
  personaId?: PersonaId;
  /** เนื้อหาคำตอบต้นทางฉบับย่อ ไว้แสดงตอนดูย้อนหลัง */
  sourceText?: string;
  title: string;
  createdAt: number;
  questions: QuizQuestion[];
  /** คำตอบที่ผู้ใช้เลือก (index ของ choices, null = ยังไม่ตอบ) */
  answers: (number | null)[];
  completedAt?: number;
  score?: number;
};

export type StudyState = {
  version: number;
  activeId: string | null;
  /** ผู้สอนที่เลือกอยู่ (ใช้กับแชตใหม่ที่ยังไม่มีข้อความ) */
  activePersonaId: PersonaId;
  sessions: Session[];
  days: DayUsage[];
  quizzes: QuizSession[];
};
