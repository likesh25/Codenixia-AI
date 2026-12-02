import { ArrowRight, CheckCircle2, Clock3, MessageSquareText } from "lucide-react";
import { Badge, Button, SectionHeading } from "../components/ui";
import { courseVisual } from "../lib/courses";

export default function Courses({ courses, onAsk, onInquire }) {
  return (
    <section id="courses" className="relative overflow-hidden bg-mist py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-line to-transparent" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            align="left"
            eyebrow="Courses & services"
            title="TechNova Academy programs"
            description="Focused, structured learning tracks designed to build practical engineering skills — each supported by AI advising and a direct admissions pathway."
          />
          <Button variant="secondary" onClick={() => onInquire()} className="shrink-0">
            Request course info
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {courses.map((course) => {
            const visual = courseVisual(course.name);
            const Icon = visual.icon;
            return (
              <article
                key={course.name}
                className="group flex flex-col rounded-2xl border border-line bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${visual.gradient} text-white shadow-md`}>
                      <Icon className="h-5.5 w-5.5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        {course.level}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold leading-snug tracking-tight text-ink">
                        {course.name}
                      </h3>
                    </div>
                  </div>
                  <Badge tone="blue" className="shrink-0">
                    <Clock3 className="h-3 w-3" />
                    {course.duration}
                  </Badge>
                </div>

                <p className="mt-5 text-sm leading-6 text-slate-600">{course.summary}</p>

                <ul className="mt-5 grid flex-1 gap-2.5 sm:grid-cols-2">
                  {course.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
                  <Button variant="outline" size="sm" onClick={() => onAsk(course)}>
                    <MessageSquareText className="h-4 w-4" />
                    Ask AI about this course
                  </Button>
                  <Button size="sm" className="ml-auto" onClick={() => onInquire(course)}>
                    Inquire now
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
