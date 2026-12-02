import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  CircleAlert,
  Info,
  MessageSquareText,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import { Brand, cn } from "../components/ui";
import { useApp } from "../context/AppContext";
import { courseVisual } from "../lib/courses";
import { formatTime } from "../lib/format";

function buildWelcome(courses) {
  const list = (courses ?? []).map((course) => `${course.name} (${course.duration})`).join(", ");
  const intro = list
    ? `I can help you explore our practical programs — ${list}.`
    : "I can help you explore our practical programs.";
  return `Hello! I'm **Codenixia AI**, Codenixia AI's course guide. ${intro} What would you like to learn about today?`;
}

export function buildQuickPrompts(courses) {
  const names = (courses ?? []).map((course) => course.name);
  const prompts = ["Which course is best if I am a complete beginner?"];
  if (names.length >= 2) prompts.push(`Compare ${names[0]} and ${names[1]}.`);
  if (names[0]) prompts.push(`What does ${names[0]} cover?`);
  if (names[1]) prompts.push(`How long is ${names[1]} and what does it teach?`);
  return prompts;
}

let messageSequence = 0;

function nextId() {
  messageSequence += 1;
  return `${Date.now()}-${messageSequence}`;
}

function createWelcomeMessage(courses) {
  return {
    id: nextId(),
    role: "assistant",
    text: buildWelcome(courses),
    at: new Date(),
    fallback: false,
  };
}

function Inline({ text }) {
  const parts = String(text ?? "").split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function RichText({ text }) {
  const lines = String(text ?? "")
    .replace(/\r/g, "")
    .split("\n");

  const nodes = [];
  let list = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      list = null;
      continue;
    }
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const type = numbered ? "ol" : "ul";
      if (!list || list.type !== type) {
        list = { type, items: [] };
        nodes.push(list);
      }
      list.items.push((bullet || numbered)[1]);
    } else {
      list = null;
      nodes.push({ type: "p", text: line });
    }
  }

  return (
    <div className="space-y-3">
      {nodes.map((node, nodeIndex) => {
        if (node.type === "p") {
          return (
            <p key={nodeIndex} className="whitespace-pre-wrap">
              <Inline text={node.text} />
            </p>
          );
        }
        const ListTag = node.type === "ol" ? "ol" : "ul";
        return (
          <ListTag
            key={nodeIndex}
            className={cn(
              "space-y-1.5 pl-5 marker:text-marigold",
              node.type === "ol" ? "list-decimal" : "list-disc",
            )}
          >
            {node.items.map((item, itemIndex) => (
              <li key={itemIndex} className="pl-0.5">
                <Inline text={item} />
              </li>
            ))}
          </ListTag>
        );
      })}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1.5" aria-label="Codenixia AI is typing">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 animate-bounce bg-brand-600"
          style={{ animationDelay: `${index * 140}ms` }}
        />
      ))}
    </div>
  );
}

export default function ChatWorkspace({ seed }) {
  const { config } = useApp();
  const [messages, setMessages] = useState(() => [createWelcomeMessage(config.courses)]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const lastSeedRef = useRef(null);

  useEffect(() => {
    setMessages((current) => {
      if (current.length === 1 && current[0]?.role === "assistant") {
        return [createWelcomeMessage(config.courses)];
      }
      return current;
    });
  }, [config.courses]);

  useEffect(() => {
    if (messages.length <= 1 && !loading) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 180)}px`;
  }, [input]);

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
              "Answering from the verified catalog right now. For exact admissions details, contact coordinator Likesh.",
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
              "I don't have an answer for that right now. Please try again in a moment. If your question is about fees, schedules, or other admissions specifics, contact coordinator Likesh through the inquiry form.",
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
    setMessages([createWelcomeMessage(config.courses)]);
    setBanner(null);
    setInput("");
    setLoading(false);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  const isFresh = messages.length === 1 && !loading;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper">
      {/* Mobile top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-paper px-4 lg:hidden">
        <Link to="/" aria-label="Back to Codenixia AI">
          <Brand compact />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 border border-line bg-white px-3 text-xs font-semibold text-ink"
          >
            <Plus className="h-3.5 w-3.5" />
            New chat
          </button>
          <Link
            to="/"
            className="inline-flex h-9 w-9 items-center justify-center border border-line bg-white text-slate-500"
            aria-label="Back to site"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-72 shrink-0 flex-col border-r border-line bg-mist/60 lg:flex">
          <div className="border-b border-line px-5 py-5">
            <Link to="/" aria-label="Back to Codenixia AI">
              <Brand />
            </Link>
          </div>

          <div className="px-3 py-4">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 w-full items-center gap-2 border border-brand-800 bg-brand-800 px-3.5 text-sm font-semibold text-paper transition hover:bg-brand-900"
            >
              <Plus className="h-4 w-4" />
              New chat
            </button>
          </div>

          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pb-4">
            <p className="px-2 pb-2 pt-3 text-[11px] font-medium text-slate-500">
              Ask about a program
            </p>
            <ul className="space-y-1">
              {(config.courses ?? []).map((course, index) => {
                const visual = courseVisual(course.name);
                const Icon = visual.icon;
                return (
                  <li key={course.name}>
                    <button
                      type="button"
                      onClick={() =>
                        sendMessage(
                          `Tell me about ${course.name}: what it covers, how long it takes, and who it is best for.`,
                        )
                      }
                      disabled={loading}
                      className="group flex w-full items-start gap-2.5 border border-transparent px-2 py-2 text-left transition hover:border-line hover:bg-white disabled:opacity-50"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border",
                          visual.accent,
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-ink">
                          {course.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-slate-500">
                          {course.duration} · {course.level}
                        </span>
                      </span>
                      <span className="ml-auto mt-1 font-display text-[11px] font-semibold text-marigold-dark">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 border-t border-line pt-4">
              <p className="px-2 text-[11px] font-medium text-slate-500">Admissions</p>
              <Link
                to="/#contact"
                className="mt-1 flex items-center gap-2 border border-transparent px-2 py-2 text-xs font-semibold text-ink transition hover:border-line hover:bg-white"
              >
                <MessageSquareText className="h-4 w-4 text-marigold-dark" />
                Send an inquiry to Likesh
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-slate-400" />
              </Link>
            </div>
          </div>

          <div className="border-t border-line px-5 py-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to the field guide
            </Link>
          </div>
        </aside>

        {/* Chat column */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="hidden h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-paper px-6 lg:flex">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center border border-marigold/40 bg-[#f8e8c8] text-marigold-dark">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-none text-ink">Codenixia AI</p>
                <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-brand-600" />
                  Course guide for Codenixia AI
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">Answers use the published catalog</p>
          </div>

          {banner ? (
            <div
              className={cn(
                "flex shrink-0 items-center gap-2 border-b px-4 py-2.5 text-xs font-medium sm:px-6",
                banner.tone === "danger"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-[#e7c98d] bg-[#fbf1dc] text-[#6d470e]",
              )}
              role="alert"
            >
              <CircleAlert className="h-3.5 w-3.5 shrink-0" />
              {banner.message}
            </div>
          ) : null}

          <div
            ref={scrollRef}
            className="scrollbar-thin min-h-0 flex-1 overflow-y-auto"
            aria-live="polite"
          >
            <div
              className={cn(
                "mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-10",
                isFresh && "flex min-h-full flex-col justify-center",
              )}
            >
              <div className="space-y-8">
                {messages.map((message) => {
                  const isUser = message.role === "user";
                  if (isUser) {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[85%]">
                          <div className="rounded-lg border border-line bg-mist px-4 py-3 text-[14px] leading-7 text-ink">
                            <p className="whitespace-pre-wrap">{message.text}</p>
                          </div>
                          <p className="mt-1.5 pr-1 text-right text-[10px] text-slate-400">
                            You · {formatTime(message.at)}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={message.id} className="flex gap-3.5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-marigold/40 bg-[#f8e8c8] text-marigold-dark">
                        <Bot className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] leading-7 text-slate-700 sm:text-[15px] sm:leading-8">
                          <RichText text={message.text} />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                          <span>Codenixia AI · {formatTime(message.at)}</span>
                          {message.fallback ? (
                            <span className="border border-[#e7c98d] bg-[#f8e8c8] px-1.5 py-0.5 font-semibold text-marigold-dark">
                              Catalog guidance
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {loading ? (
                  <div className="flex gap-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-marigold/40 bg-[#f8e8c8] text-marigold-dark">
                      <Bot className="h-4 w-4" />
                    </span>
                    <div className="flex h-8 items-center">
                      <TypingDots />
                    </div>
                  </div>
                ) : null}
              </div>

              {isFresh ? (
                <div className="mt-10">
                  <p className="text-[11px] font-medium text-slate-500">Try asking</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {buildQuickPrompts(config.courses).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="border border-line bg-white px-4 py-3 text-left text-xs leading-5 text-slate-600 transition hover:border-brand-400 hover:bg-mist hover:text-ink"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  <div className="mt-8 hidden items-start gap-2.5 border-t border-line pt-5 text-xs leading-5 text-slate-500 sm:flex">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                    <p>
                      Codenixia answers from the verified course catalog. For fees, schedules, or
                      enrolment details, it will say so and point you to coordinator Likesh.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 bg-gradient-to-t from-paper via-paper to-transparent px-4 pb-4 pt-2 sm:px-6">
            <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
              <div className="rounded-xl border border-line bg-white p-2 shadow-[0_10px_30px_-24px_rgba(23,35,29,0.55)] transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10">
                <label htmlFor="chat-message" className="sr-only">
                  Ask Codenixia AI a question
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
                  placeholder="Ask about a course, a track, or where to start..."
                  className="max-h-44 min-h-[2.75rem] w-full resize-none bg-transparent px-2.5 py-2.5 text-sm leading-6 text-ink outline-none placeholder:text-slate-400"
                />
                <div className="flex items-center justify-between gap-3 border-t border-line/70 px-1 pt-2">
                  <p className="hidden text-[10px] text-slate-400 sm:block">
                    Enter to send · Shift + Enter for a new line
                  </p>
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 bg-brand-800 px-3.5 text-xs font-semibold text-paper transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loading ? (
                      "Thinking..."
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Send
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="mx-auto mt-2 max-w-xl px-1 text-center text-[10px] leading-4 text-slate-400">
                AI can make mistakes. Verify admissions details with coordinator Likesh before
                enrolling.
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
