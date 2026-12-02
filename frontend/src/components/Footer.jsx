import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import { Brand } from "./ui";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-pine-deep text-paper">
      <div className="absolute inset-0 bg-contour-dark opacity-50" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 border-b border-paper/15 pb-12 md:grid-cols-[1.25fr_0.6fr_0.8fr]">
          <div>
            <Brand dark />
            <p className="mt-6 max-w-md text-sm leading-7 text-paper/65">
              A practical course guide for people building their next technical skill.
              Codenixia AI answers from the verified catalog; the admissions team handles the
              rest.
            </p>
            <Link
              to="/chat"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-marigold hover:text-[#f2c36f]"
            >
              Ask the guide
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-paper">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-paper/60">
              <li>
                <Link className="hover:text-paper" to="/#about">
                  About the guide
                </Link>
              </li>
              <li>
                <Link className="hover:text-paper" to="/#courses">
                  Course catalog
                </Link>
              </li>
              <li>
                <Link className="hover:text-paper" to="/chat">
                  Codenixia AI
                </Link>
              </li>
              <li>
                <Link className="hover:text-paper" to="/#contact">
                  Course inquiry
                </Link>
              </li>
              <li>
                <Link className="hover:text-paper" to="/admin/login">
                  Admin dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-paper">Admissions</h3>
            <ul className="mt-4 space-y-3 text-sm text-paper/60">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-marigold" />
                admissions@technova-academy.example
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-marigold" />
                240 Innovation Way, Tech Park
              </li>
              <li className="text-paper/45">
                Coordinator: Likesh
                <br />
                Mon–Fri, 9:00 AM – 6:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 text-xs text-paper/40 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Codenixia AI. All rights reserved.</span>
          <span>Fictional demo organization · React, Tailwind, Flask, SQLite, Gemini</span>
        </div>
      </div>
    </footer>
  );
}
