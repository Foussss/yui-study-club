"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

type Message = {
  role: "user" | "model";
  text: string;
};

const SUGGESTIONS = [
  { title: "ทักทายน้องยูอิ", desc: "ลองชวนคุยดูสิว่าจะโดนบ่นไหม" },
  { title: "ขอกำลังใจหน่อย", desc: "วันนี้เหนื่อยมากเลย ยูอิปลอบหน่อย" },
];

export default function ChatPage() {
  const [password, setPassword] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isCheckingAuth) return;

    setIsCheckingAuth(true);
    setAuthError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, checkOnly: true }),
      });

      const data = await response.json();

      if (response.ok && data.authorized) {
        setIsUnlocked(true);
      } else {
        setAuthError(data.error || "รหัสผ่านไม่ถูกต้องยะ!");
      }
    } catch {
      setAuthError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ยะ!");
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    setInput("");
    setIsLoading(true);

    const updatedMessages: Message[] = [...messages, { role: "user", text: textToSend }];
    setMessages(updatedMessages);

    try {
      const apiHistory = messages.slice(-10).map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToSend, history: apiHistory, password }),
      });

      const data = await response.json();

      if (data.reply) {
        setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
      } else {
        setMessages((prev) => [...prev, { role: "model", text: "Error: " + data.error }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: "model", text: "ชิ! เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ยะ!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };
  // หน้าจอที่ 1: หน้าใส่รหัสผ่าน (Liquid Glass สีชมพู)
  if (!isUnlocked) {
    return (
      <div className="relative flex flex-col items-center justify-center h-screen bg-black text-white px-5 overflow-hidden">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] rounded-full bg-pink-500/20 blur-[130px]" />

        <div className="z-10 w-full max-w-sm p-7 rounded-3xl bg-pink-500/[0.11] backdrop-blur-2xl border border-pink-400/30 shadow-[0_8px_40px_rgba(236,72,153,0.22),inset_0_1px_1px_rgba(255,255,255,0.25)] text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 border border-white/30 flex items-center justify-center text-xl font-bold shadow-[0_0_20px_rgba(236,72,153,0.5)]">
            Y
          </div>

          <h1 className="text-xl font-semibold text-white mb-1">
            พื้นที่ส่วนตัวของยูอิ
          </h1>
          <p className="text-xs text-white/65 font-light mb-6">
            ใส่รหัสผ่านมาก่อนสิยะ ไม่งั้นฉันไม่ให้เข้าหรอก!
          </p>

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="กรอกรหัสผ่าน..."
              className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-pink-400/30 focus:border-pink-400 text-center text-white placeholder-white/40 text-sm focus:outline-none transition"
            />

            {authError && (
              <p className="text-xs text-pink-300 font-medium animate-pulse">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isCheckingAuth || !password.trim()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 disabled:from-white/10 disabled:to-white/10 disabled:text-white/30 text-white font-medium text-sm transition shadow-[0_0_20px_rgba(236,72,153,0.35)]"
            >
              {isCheckingAuth ? "กำลังตรวจสอบ..." : "ปลดล็อกเข้าแชต"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // หน้าจอที่ 2: หน้าแชตหลัก
  return (
    <div className="relative flex flex-col h-screen bg-black text-white overflow-hidden">
      <div className="pointer-events-none absolute top-[-12%] left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-pink-500/20 blur-[130px]" />

      {/* แถบด้านบน */}
      <header className="z-10 flex items-center justify-between px-5 py-4 max-w-3xl w-full mx-auto">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-pink-500/[0.12] backdrop-blur-2xl border border-pink-400/30 shadow-[0_8px_32px_rgba(236,72,153,0.18)]">
          <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
          <span className="font-semibold text-sm text-white">Yui AI</span>
          <span className="text-xs text-white/75 font-light">• ซึนเดเระ</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMessages([])}
            className="px-3.5 py-1.5 rounded-full bg-pink-500/[0.12] hover:bg-pink-500/[0.25] backdrop-blur-2xl border border-pink-400/30 text-xs text-white transition"
          >
            ล้างแชต
          </button>
          <button
            onClick={() => {
              setIsUnlocked(false);
              setPassword("");
            }}
            className="px-3.5 py-1.5 rounded-full bg-pink-500/[0.12] hover:bg-pink-500/[0.25] backdrop-blur-2xl border border-pink-400/30 text-xs text-white transition"
          >
            ล็อก
          </button>
        </div>
      </header>
      {/* พื้นที่แสดงข้อความแชต */}
      <div className="z-10 flex-1 overflow-y-auto px-5 py-4 max-w-3xl w-full mx-auto space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-end pb-4">
            <div className="text-center mb-8">
              <h1 className="text-2xl sm:text-3xl font-semibold text-white mb-1.5">
                มีอะไรก็รีบพูดมาสิยะ!
              </h1>
              <p className="text-sm text-white/60 font-light">
                ฉันไม่ได้ว่างรอคุยกับนายทั้งวันหรอกนะ
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUGGESTIONS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => sendMessage(item.title)}
                  className="text-left p-4 rounded-3xl bg-pink-500/[0.09] hover:bg-pink-500/[0.18] backdrop-blur-2xl border border-pink-400/25 hover:border-pink-400/50 transition-all"
                >
                  <div className="text-sm font-medium text-white">{item.title}</div>
                  <div className="text-xs text-white/65 font-light mt-1">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 pb-2">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                                <div
                  className={`text-sm leading-relaxed overflow-x-auto ${
                    msg.role === "user"
                      ? "max-w-[82%] px-4 py-3 rounded-3xl rounded-br-md bg-gradient-to-tr from-pink-600 to-pink-500 text-white shadow-[0_4px_20px_rgba(236,72,153,0.3)] whitespace-pre-wrap"
                      : "w-full py-2 text-white/95 space-y-3"
                  }`}
                >

                  {msg.role === "user" ? (
                    msg.text
                  ) : (
                    <ReactMarkdown
                      remarkPlugins={[remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                    >
                      {msg.text}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-3xl rounded-bl-md bg-pink-500/[0.11] backdrop-blur-2xl border border-pink-400/25 text-xs text-pink-200 animate-pulse">
                  ยูอิกำลังพิมพ์...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* ช่องพิมพ์ข้อความด้านล่าง */}
      <div className="z-10 px-5 pb-5 pt-2 max-w-3xl w-full mx-auto">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 p-2 rounded-full bg-pink-500/[0.11] backdrop-blur-2xl border border-pink-400/30 shadow-[0_8px_32px_rgba(236,72,153,0.18)]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="พิมพ์ข้อความคุยกับยูอิ..."
            disabled={isLoading}
            className="flex-1 bg-transparent px-4 py-2 text-sm text-white placeholder-white/45 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-5 py-2.5 rounded-full bg-gradient-to-tr from-pink-600 to-pink-400 hover:from-pink-500 hover:to-pink-300 disabled:from-white/10 disabled:to-white/10 disabled:text-white/30 text-white text-sm font-medium transition-all"
          >
            ส่ง
          </button>
        </form>
      </div>
    </div>
  );
}
