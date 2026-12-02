import { ArrowRight, ArrowUpRight, Clock3, MessageSquareText } from "lucide-react";
import { SectionHeading } from "../components/ui";
import { courseVisual } from "../lib/courses";

export default function Courses({ courses = [], onAsk, onInquire }) {
  const courseList = Array.isArray(courses) ? courses : [];
  return (
    <section id="courses" className="relative border-b border-line bg-mist py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="The catalog"
            title="Catalog tracks, built around real projects."
            description="Every program is taught in a small cohort with guided builds, review, and a final piece you can show. Pick a track to read the full entry."
          />
          <p className="shrink-0 font-display text-5xl font-semibold tracking-[-0.04em] text-brand-800/25 md:text-right">
            {String(courseList.length).padStart(2, "0")}
            <span className="ml-2 align-middle font-sans text-xs font-medium tracking-normal text-slate-500">
              programs
            </span>
          </p>
        </div>

        <div className="mt-12">
          <div className="hidden grid-cols-[3.5rem_minmax(0,1fr)_9rem] gap-6 border-b border-line pb-3 text-xs font-medium text-slate-500 md:grid">
            <span>No.</span>
            <span>Program</span>
            <span>Details</span>
          </div>

          <ol className="divide-y divide-line border-b border-line md:border-t-0">
            {courseList.map((course, index) => {
              const visual = courseVisual(course.name);
              const Icon = visual.icon;
              return (
                <li key={course.name} className="group">
                  <article className="grid gap-5 py-7 md:grid-cols-[3.5rem_minmax(0,1fr)_9rem] md:gap-6 md:py-8">
                    <div className="flex items-center gap-3 md:block">
                      <span className="font-display text-2xl font-semibold text-marigold-dark">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`ml-auto flex h-9 w-9 items-center justify-center border md:mt-3 md:ml-0 ${visual.accent}`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[1.7rem]">
                        {course.name}
                      </h3>
                      <p className="mt-2.5 max-w-2xl text-sm leading-7 text-slate-600">
                        {course.summary}
                      </p>

                      <ul className="mt-4 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                        {(course.highlights ?? []).map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                          >
                            <span
                              className="mt-[0.45rem] h-1 w-1 shrink-0 bg-marigold"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 flex flex-wrap gap-2 md:hidden">
                        <button
                          type="button"
                          onClick={() => onAsk(course)}
                          className="inline-flex h-9 items-center gap-1.5 border border-line bg-paper px-3 text-xs font-semibold text-ink transition hover:border-brand-400"
                        >
                          <MessageSquareText className="h-3.5 w-3.5" />
                          Ask the guide
                        </button>
                        <button
                          type="button"
                          onClick={() => onInquire(course)}
                          className="inline-flex h-9 items-center gap-1.5 bg-brand-800 px-3 text-xs font-semibold text-paper transition hover:bg-brand-900"
                        >
                          Request details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-row items-start justify-between gap-4 md:flex-col md:items-stretch md:justify-between md:border-l md:border-line md:pl-6">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                          <Clock3 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                          {course.duration}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">{course.level}</p>
                      </div>

                      <div className="hidden flex-col items-start gap-2 md:flex">
                        <button
                          type="button"
                          onClick={() => onAsk(course)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 transition hover:text-brand-950"
                        >
                          <MessageSquareText className="h-3.5 w-3.5" />
                          Ask the guide
                        </button>
                        <button
                          type="button"
                          onClick={() => onInquire(course)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-marigold-dark transition hover:text-[#6d470e]"
                        >
                          Request details
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="mt-6 text-xs leading-6 text-slate-500">
          Not sure which track fits? The guide can compare any two programs, or you can send one
          inquiry and let admissions recommend a path.
        </p>
      </div>
    </section>
  );
}
