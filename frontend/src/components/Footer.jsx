import { Link } from "react-router-dom";
import { Clock3, Mail, MapPin } from "lucide-react";
import { Brand } from "./ui";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.55fr_0.75fr]">
          <div>
            <Brand dark />
            <p className="mt-5 max-w-md text-sm leading-6 text-slate-400">
              BizAssist AI is an AI-powered course advising and admissions automation assistant
              built for prospective TechNova Academy students.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Fictional demo organization created for an educational assessment.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><a className="transition hover:text-white" href="#about">About BizAssist AI</a></li>
              <li><a className="transition hover:text-white" href="#courses">Courses &amp; services</a></li>
              <li><a className="transition hover:text-white" href="#chatbot">AI assistant</a></li>
              <li><a className="transition hover:text-white" href="#contact">Course inquiry</a></li>
              <li>
                <Link className="transition hover:text-white" to="/admin/login">
                  Admin dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              Contact (fictional)
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                admissions@technova-academy.example
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                240 Innovation Way, Tech Park
              </li>
              <li className="flex items-start gap-2.5">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                Advising hours: Mon–Fri, 9:00 AM – 6:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 TechNova Academy. All rights reserved.</span>
          <span>Built with React, Tailwind CSS, Flask, SQLite &amp; Google Gemini</span>
        </div>
      </div>
    </footer>
  );
}
