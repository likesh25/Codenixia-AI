import { Bot, DatabaseZap, MailCheck, Sparkles } from "lucide-react";
import { SectionHeading } from "../components/ui";

const features = [
  {
    icon: Bot,
    tone: "bg-brand-50 text-brand-700 ring-brand-100",
    title: "Grounded AI course advising",
    description:
      "BizAssist AI answers curriculum and duration questions using verified TechNova Academy catalog data — no fabricated prices, certifications, or placement claims.",
    tag: "Google Gemini",
  },
  {
    icon: DatabaseZap,
    tone: "bg-violet-50 text-violet-700 ring-violet-100",
    title: "Reliable lead persistence",
    description:
      "Every inquiry is validated on the client and server, checked for duplicates, and stored immediately in SQLite so prospective student records are never lost.",
    tag: "SQLite",
  },
  {
    icon: MailCheck,
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    title: "Instant SMTP & admin tracking",
    description:
      "Submitted leads trigger admissions email alerts and appear in a protected dashboard with search, filters, lead details, and one-click email retry controls.",
    tag: "Automation",
  },
];

export default function About() {
  return (
    <section id="about" className="relative bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            align="left"
            eyebrow="About BizAssist AI"
            title="An automated support workflow built for student success"
            description="BizAssist AI combines grounded conversations, structured lead capture, durable database storage, and real-time admissions notifications in one focused experience."
            className="max-w-2xl"
          />
          <div className="hidden shrink-0 items-center gap-2 rounded-full border border-line bg-mist px-4 py-2 text-xs font-semibold text-slate-600 lg:flex">
            <Sparkles className="h-4 w-4 text-brand-600" />
            Powered by Google Gemini
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="group relative overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <div className="absolute right-0 top-0 h-28 w-28 translate-x-8 -translate-y-8 rounded-full bg-brand-50 opacity-70 transition group-hover:scale-125" aria-hidden="true" />
                <div className={`relative flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${feature.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="relative mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  {feature.tag}
                </p>
                <h3 className="relative mt-2 font-display text-lg font-bold tracking-tight text-ink">
                  {feature.title}
                </h3>
                <p className="relative mt-2.5 text-sm leading-6 text-slate-600">{feature.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
