import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, MessageCircle, Sparkles } from "lucide-react";
import { Badge } from "../components/ui";

const facts = [
  { label: "Programs", value: "4" },
  { label: "Length", value: "8–12 weeks" },
  { label: "Format", value: "Project-led" },
  { label: "Support", value: "AI + human" },
];

export default function Hero({ courses }) {
  return (
    <section id="top" className="relative overflow-hidden bg-pine text-paper">
      <div className="absolute inset-0 bg-contour-dark opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 top-24 h-[26rem] w-[26rem] rounded-full border border-marigold/25"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-10 top-40 h-[18rem] w-[18rem] rounded-full border border-paper/10"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl gap-14 px-4 pb-16 pt-32 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-20 lg:pb-20 lg:pt-40">
        <div className="animate-fade-up">
          <p className="flex items-center gap-3 text-sm font-medium text-marigold">
            <Sparkles className="h-4 w-4" />
            Codenixia AI · 2026 field guide
          </p>

          <h1 className="mt-7 max-w-2xl font-display text-[2.9rem] font-semibold leading-[0.97] tracking-[-0.035em] text-paper sm:text-6xl lg:text-[4.35rem]">
            A field guide
            <br />
            to your next skill.
          </h1>

          <p className="mt-7 max-w-xl text-base leading-7 text-paper/70 sm:text-lg sm:leading-8">
            Practical technology programs, each built around guided projects. Use Codenixia
            AI to compare the tracks, then talk to a real coordinator when you are ready.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/chat">
              <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-paper bg-paper px-6 text-sm font-semibold text-brand-900 transition hover:bg-white sm:w-auto">
                <MessageCircle className="h-4 w-4" />
                Ask Codenixia
              </span>
            </Link>
            <a href="#courses">
              <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-paper/35 px-6 text-sm font-semibold text-paper transition hover:border-paper/70 hover:bg-paper/10 sm:w-auto">
                Browse the catalog
                <ArrowRight className="h-4 w-4" />
              </span>
            </a>
          </div>

          <p className="mt-8 max-w-md text-sm leading-6 text-paper/50">
            Not sure where to start? Tell the assistant what you want to build. It will answer
            from the catalog and point you to Likesh for anything admissions-specific.
          </p>
        </div>

        <div className="relative animate-fade-up [animation-delay:120ms]">
          <div className="absolute -left-5 -top-5 hidden h-20 w-20 border border-marigold/40 lg:block" aria-hidden="true" />
          <div className="relative border border-paper/25 bg-paper p-2 text-ink shadow-[10px_10px_0_rgba(10,36,27,0.28)] lg:rotate-[0.5deg]">
            <div className="border border-line">
              <div className="flex items-end justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <p className="font-display text-xl font-semibold tracking-[-0.02em]">
                    Program index
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Full catalog, one guide</p>
                </div>
                <Badge tone="amber">2026</Badge>
              </div>

              <ol>
                {courses.map((course, index) => (
                  <li key={course.name} className="border-b border-line last:border-b-0">
                    <a
                      href="#courses"
                      className="group flex items-start gap-4 px-5 py-4 transition hover:bg-mist/70"
                    >
                      <span className="mt-1 w-7 shrink-0 font-display text-lg font-semibold text-marigold-dark">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[17px] font-semibold leading-snug tracking-[-0.01em]">
                          {course.name}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                          <span>{course.duration}</span>
                          <span>{course.level}</span>
                        </span>
                      </span>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-brand-800" />
                    </a>
                  </li>
                ))}
              </ol>

              <div className="flex items-center justify-between gap-3 bg-brand-800 px-5 py-3.5 text-paper">
                <span className="text-xs text-paper/75">Need a recommendation?</span>
                <Link
                  to="/chat"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-marigold hover:text-[#f2c36f]"
                >
                  Ask the guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-paper/15">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-paper/15 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {facts.map((fact) => (
            <div key={fact.label} className="px-2 py-5 first:pl-0 sm:px-6">
              <dt className="text-[11px] font-medium text-paper/45">{fact.label}</dt>
              <dd className="mt-1 font-display text-xl font-semibold tracking-[-0.02em] text-paper">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
