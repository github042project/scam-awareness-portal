"use client";
/**
 * Cyber Learning Assistant — an in-course chatbot that answers only from the
 * approved course content (via /api/assistant). Opens from its own floating
 * button and from the rail's Help icon (which dispatches `pa:open-assistant`).
 */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING: Msg = {
  role: "assistant",
  content: "Hi! I'm your Cyber Learning Assistant. Ask me anything about this course — like how to spot a phishing email or how to report one.",
};

const QUICK_ACTIONS = [
  { label: "Explain this lesson", prompt: "Explain this lesson in simple terms." },
  { label: "Real-world example", prompt: "Give a real-world example related to this lesson." },
  { label: "Summarise", prompt: "Summarise the key points of this lesson." },
  { label: "Practice questions", prompt: "Give me 3 quick practice questions about this lesson, with the answers." },
];

export function CourseAssistant() {
  const { token } = useCourse();
  const content = useContent();
  const pathname = usePathname();
  const slug = pathname?.match(/\/lesson\/([^/?#]+)/)?.[1];
  const lessonTitle = content.lessons.find((l) => l.slug === slug)?.title ?? "";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener("pa:open-assistant", openIt);
    return () => window.removeEventListener("pa:open-assistant", openIt);
  }, []);

  useEffect(() => {
    if (open) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, loading]);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, lesson: lessonTitle, messages: next.filter((m) => m !== GREETING) }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: res.ok ? data.reply : data.error || "Something went wrong." }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "I couldn't reach the assistant. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-cta fixed bottom-5 left-5 z-30 shadow-lg"
          aria-label="Open the Cyber Learning Assistant"
        >
          <Sparkles size={16} aria-hidden /> Learning Assistant
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Cyber Learning Assistant"
          className="learn lms-reveal fixed bottom-5 left-5 z-40 flex h-[70vh] max-h-[560px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-line bg-ink px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15"><Bot size={17} aria-hidden /></span>
              <div>
                <p className="text-[13.5px] font-semibold leading-tight">Cyber Learning Assistant</p>
                <p className="text-[11px] text-white/70">Available during your course</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-md text-white/80 hover:bg-white/15 hover:text-white"><X size={16} aria-hidden /></button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-canvas px-3.5 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed ${m.role === "user" ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm border border-line bg-surface text-ink"}`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-line bg-surface px-3.5 py-2.5 text-ink-muted">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" />
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick actions (context-aware) */}
          {lessonTitle && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-line bg-surface px-2.5 pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_ACTIONS.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  disabled={loading}
                  onClick={() => send(a.prompt)}
                  className="shrink-0 whitespace-nowrap rounded-full border border-line px-3 py-1 text-[12px] font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-50"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className={`bg-surface p-2.5 ${lessonTitle ? "" : "border-t border-line"}`}>
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder="Ask about this lesson…"
                className="field max-h-28 min-h-[40px] flex-1 resize-none"
              />
              <button type="button" onClick={() => send()} disabled={!input.trim() || loading} aria-label="Send" className="btn-cta h-10 w-10 shrink-0 !px-0">
                <Send size={16} aria-hidden />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10.5px] text-ink-muted">Answers come from this course. Never share passwords or OTPs.</p>
          </div>
        </div>
      )}
    </>
  );
}
