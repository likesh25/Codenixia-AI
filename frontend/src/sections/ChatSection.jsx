import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CircleAlert,
  Info,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import { api } from "../lib/api";
import { cn } from "../components/ui";
import { formatTime } from "../lib/format";

const WELCOME =
  "Hello! I'm **BizAssist AI**, TechNova Academy's course support assistant. I can help you explore our four programs — Python Programming (8 weeks), Web Development (10 weeks), Artificial Intelligence & Machine Learning (12 weeks), and Cloud Computing (8 weeks). What would you like to learn about today?";

const quickPrompts = [
  "Compare Python Programming and AI & Machine Learning.",
  "Which course is best if I am a complete beginner?",
  "What does the Cloud Computing 8-week course cover?",
  "How long is Web Development and what does it teach?",
];

let messageSequence = 0;

function nextId() {
  messageSequence += 1;
  return `${Date.now()}-${messageSequence}`;
}

function createWelcomeMessage() {
  return {
    id: nextId(),
    role: "assistant",
    text: WELCOME,
    at: new Date(),
    fallback: false,
  };
}

function RichText({ text }) {
  const lines = String(text ?? "").split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, lineIndex) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={`${lineIndex}-${line.slice(0, 8)}`} className={cn("whitespace-pre-wrap", line.trim().startsWith("- ") && "pl-1.5")}>
            {parts.map((part, partIndex) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={partIndex} className="font-semibold text-ink">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={partIndex}>{part}</span>
              ),
            )}
            {line.length === 0 ? "\u00A0" : null}
          </p>
        );
      })}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1" aria-label="BizAssist AI is typing">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
          style={{ animationDelay: `${index * 140}ms` }}
        />
      ))}
    </div>
  );
}

export default function ChatSection({ seed }) {
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const lastSeedRef = useRef(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText ?? "").trim();
      if (!text || loading) return;

      setBanner(null);
      setInput("");
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "user", text, at: new Date(), fallback: false },
      ]);
      setLoading(true);

      try {
        const data = await api.chat(text);
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            text: data.reply,
            at: new Date(),
            fallback: Boolean(data.used_fallback),
          },
        ]);
        if (data.used_fallback) {
          setBanner({
            tone: "warning",
            message:
              "I'm answering from the verified course catalog right now. For exact admissions details, contact our coordinator Amit.",
          });
        }
      } catch (error) {
        setBanner({ tone: "danger", message: error.message });
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            text:
              "I don't have an answer for that right now. Please try again in a moment. If your question is about fees, schedules, or other admissions specifics, contact our coordinator Amit through the inquiry form below.",
            at: new Date(),
            fallback: true,
          },
        ]);
      } finally {
        setLoading(false);
        window.setTimeout(() => inputRef.current?.focus(), 20);
      }
    },
    [loading],
  );

  useEffect(() => {
    if (!seed?.id || seed.id === lastSeedRef.current) return;
    lastSeedRef.current = seed.id;
    if (seed.prompt) sendMessage(seed.prompt);
  }, [seed, sendMessage]);

  async function handleReset() {
    try {
      await api.resetChat();
    } catch {
      // Reset is best-effort; the UI still starts a fresh local conversation.
    }
    setMessages([createWelcomeMessage()]);
    setBanner(null);
    setInput("");
    setLoading(false);
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  return (
    <section id="chatbot" className="relative overflow-hidden bg-white py-20 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-brand-50 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
          <div className="lg:sticky lg:top-28">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-600">
              Interactive AI support
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl">
              Chat with BizAssist AI
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Not sure which program fits your skills and goals? Ask for a quick comparison,
              curriculum breakdown, or a beginner-friendly recommendation.
            </p>

            <div className="mt-7 rounded-2xl border border-line bg-mist p-4">
              <p className="text-xs font-semibold text-slate-700">Try a quick question</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    disabled={loading}
                    className="rounded-lg border border-line bg-white px-3 py-2 text-left text-[11px] font-medium leading-4 text-slate-600 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 text-xs leading-5 text-slate-500">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <span>
                BizAssist AI provides catalog-grounded guidance. For admissions specifics, submit
                the inquiry form below.
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-ink px-4 py-3.5 text-white sm:px-5">
              <div className="flex items-center gap-3">
                <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/20 ring-1 ring-brand-300/30">
                  <Bot className="h-5 w-5 text-brand-200" />
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">BizAssist AI</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-400" />
                    TechNova Academy course advisor
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New chat
              </button>
            </div>

            {banner ? (
              <div
                className={cn(
                  "flex items-center gap-2 border-b px-4 py-2.5 text-xs font-medium",
                  banner.tone === "danger"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-amber-200 bg-amber-50 text-amber-800",
                )}
                role="alert"
              >
                <CircleAlert className="h-3.5 w-3.5 shrink-0" />
                {banner.message}
              </div>
            ) : null}

            <div
              ref={scrollRef}
              className="scrollbar-thin h-[26rem] overflow-y-auto bg-[radial-gradient(circle_at_top,_#f8fafc,_#ffffff_60%)] p-4 sm:h-[30rem] sm:p-5"
              aria-live="polite"
            >
              <div className="space-y-5">
                {messages.map((message) => {
                  const isUser = message.role === "user";
                  return (
                    <div
                      key={message.id}
                      className={cn("flex items-end gap-2.5", isUser ? "flex-row-reverse" : "flex-row")}
                    >
                      <span
                        className={cn(
                          "mb-5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1",
                          isUser
                            ? "bg-brand-600 text-white ring-brand-700/20"
                            : "bg-brand-50 text-brand-700 ring-brand-200",
                        )}
                        aria-hidden="true"
                      >
                        {isUser ? <UserRound className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                      </span>
                      <div className={cn("max-w-[86%] sm:max-w-[80%]", isUser && "text-right")}>
                        <div
                          className={cn(
                            "inline-block rounded-2xl px-3.5 py-2.5 text-left text-[13px] leading-6 shadow-sm",
                            isUser
                              ? "rounded-br-md bg-brand-600 text-white"
                              : "rounded-bl-md border border-line bg-white text-slate-700",
                          )}
                        >
                          {isUser ? <p className="whitespace-pre-wrap">{message.text}</p> : <RichText text={message.text} />}
                        </div>
                        <div className={cn("mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-400", isUser && "justify-end")}>
                          <span>{isUser ? "You" : "BizAssist AI"} · {formatTime(message.at)}</span>
                          {message.fallback ? (
                            <span className="rounded-full bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                              Catalog guidance
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {loading ? (
                  <div className="flex items-end gap-2.5">
                    <span className="mb-5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 ring-1 ring-brand-200">
                      <Sparkles className="h-4 w-4 text-brand-700" />
                    </span>
                    <div className="rounded-2xl rounded-bl-md border border-line bg-white px-4 py-2.5 shadow-sm">
                      <TypingDots />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="border-t border-line bg-white p-3">
              <div className="flex items-end gap-2 rounded-xl border border-line bg-white p-1.5 shadow-sm transition focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-500/10">
                <label htmlFor="chat-message" className="sr-only">
                  Ask BizAssist AI a question
                </label>
                <textarea
                  id="chat-message"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage(input);
                    }
                  }}
                  maxLength={1000}
                  placeholder="Ask about courses, durations, or which track fits your goals..."
                  className="max-h-28 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-ink outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </div>
              <p className="mt-1.5 px-1 text-[10px] text-slate-400">
                Press Enter to send · Shift + Enter for a new line
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
