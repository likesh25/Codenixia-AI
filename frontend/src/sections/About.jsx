import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, MessagesSquare, UserRound } from "lucide-react";
import { SectionHeading } from "../components/ui";

const steps = [
  {
    number: "01",
    icon: BookOpen,
    title: "Read the catalog",
    description:
      "Each program lists its length, level, topics, and the kind of work you will produce. Start with the track that matches what you want to build.",
  },
  {
    number: "02",
    icon: MessagesSquare,
    title: "Ask the guide",
    description:
      "Codenixia AI answers from the same catalog you are reading. It can compare tracks, explain a syllabus, and tell you honestly when a detail is not available.",
  },
  {
    number: "03",
    icon: UserRound,
    title: "Talk to admissions",
    description:
      "Fees, schedules, and enrolment specifics go to coordinator Likesh. Send one inquiry and the admissions team follows up with the exact details.",
  },
];

export default function About() {
  return (
    <section id="about" className="relative border-b border-line bg-paper py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading
              eyebrow="How this guide works"
              title="A short guide to choosing well."
              description="Codenixia AI teaches practical technical tracks through guided projects. This page is the catalog and the front desk in one place — read the programs, ask the assistant, or send a note to admissions."
            />

            <div className="mt-8 border-l-2 border-marigold bg-mist px-5 py-4">
              <p className="text-sm leading-6 text-slate-700">
                The assistant will never invent a price, a start date, or a placement rate. If a
                detail is not in the catalog, it says so and points you to a person who knows.
              </p>
            </div>

            <Link
              to="/chat"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-800 hover:text-brand-950"
            >
              Open the full guide
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <ol className="divide-y divide-line border-y border-line">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.number} className="group grid grid-cols-[3rem_1fr] gap-5 py-7 sm:grid-cols-[4rem_1fr]">
                  <div>
                    <span className="font-display text-2xl font-semibold text-marigold-dark">
                      {step.number}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4.5 w-4.5 text-brand-700" aria-hidden="true" />
                      <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-2.5 max-w-xl text-sm leading-7 text-slate-600">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
