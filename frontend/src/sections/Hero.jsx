import { ArrowRight, Clock3, MessageCircle, Sparkles, Zap } from "lucide-react";
import { Badge, Button } from "../components/ui";
import { courseVisual } from "../lib/courses";

const stats = [
  { value: "4", label: "Career-focused programs" },
  { value: "24/7", label: "AI course assistance" },
  { value: "100%", label: "Validated lead capture" },
  { value: "<15m", label: "Duplicate protection" },
];

export default function Hero({ courses, onAsk, onExplore }) {
  return (
    <section id="top" className="relative overflow-hidden bg-ink pb-16 pt-28 text-white sm:pb-20 lg:pt-32">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-brand-600/25 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 top-32 h-[28rem] w-[28rem] rounded-full bg-cyan-500/15 blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16">
          <div className="animate-fade-up">
            <Badge tone="blue" className="border border-brand-300/30 bg-brand-500/15 text-brand-200 ring-brand-300/20">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by BizAssist AI · TechNova Academy
            </Badge>

            <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.06] tracking-[-0.045em] sm:text-5xl lg:text-[3.65rem]">
              Practical technology programs, guided by{" "}
              <span className="text-gradient">intelligent course advising.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              Explore hands-on programs in Python, Web Development, AI &amp; Machine Learning, and
              Cloud Computing — with instant answers from <strong className="font-semibold text-white">BizAssist AI</strong>{" "}
              and seamless admissions follow-up.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button variant="light" size="lg" onClick={() => onAsk("Which course is best for a complete beginner?")}>
                <MessageCircle className="h-4 w-4" />
                Ask BizAssist AI
              </Button>
              <Button variant="white" size="lg" onClick={onExplore}>
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Grounded in verified catalog data
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Instant admissions follow-up
              </span>
            </div>
          </div>

          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div
              className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-400/20 via-transparent to-cyan-400/10 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.07] shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/20 ring-1 ring-brand-300/30">
                    <Sparkles className="h-4.5 w-4.5 text-brand-200" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">Academy Program Snapshot</p>
                    <p className="text-[11px] text-slate-400">Structured learning tracks</p>
                  </div>
                </div>
                <Badge tone="cyan" className="border border-cyan-300/20 bg-cyan-400/10 text-cyan-200 ring-cyan-300/20">
                  {courses.length} Programs
                </Badge>
              </div>

              <div className="space-y-2 p-4">
                {courses.map((course) => {
                  const visual = courseVisual(course.name);
                  const Icon = visual.icon;
                  return (
                    <div
                      key={course.name}
                      className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.045] px-3 py-2.5 transition hover:border-white/15 hover:bg-white/[0.08]"
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${visual.gradient} text-white shadow-sm`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-white/95">
                          {course.name}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock3 className="h-3 w-3" />
                          {course.duration} · {course.level}
                        </span>
                      </span>
                      <span className="text-[10px] font-semibold text-brand-300">View</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 border-t border-white/10 bg-white/[0.03] px-5 py-3.5 text-[11px] text-slate-400">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                AI assistant online · Automated admissions notifications
              </div>
            </div>
          </div>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:mt-16 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-ink/85 px-5 py-4 backdrop-blur">
              <dt className="text-[11px] text-slate-400">{stat.label}</dt>
              <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-white">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
