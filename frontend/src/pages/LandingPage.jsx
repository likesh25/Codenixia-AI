import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, MessagesSquare } from "lucide-react";
import { useApp } from "../context/AppContext";
import Hero from "../sections/Hero";
import About from "../sections/About";
import Courses from "../sections/Courses";
import ContactSection from "../sections/ContactSection";

function scrollToId(id) {
  const node = document.getElementById(id);
  if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
}

function ChatInvite() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-pine text-paper">
      <div className="absolute inset-0 bg-contour-dark opacity-60" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-sm font-medium text-marigold">
            <MessagesSquare className="h-4 w-4" />
            Not sure yet?
          </p>
          <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
            Ask the guide before you choose.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-paper/65">
            Compare two tracks, check what a program covers, or ask which one fits a complete
            beginner. It answers from the catalog in seconds.
          </p>
        </div>
        <Link
          to="/chat"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 border border-paper bg-paper px-6 text-sm font-semibold text-brand-900 transition hover:bg-white"
        >
          Open Codenixia
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { config } = useApp();
  const navigate = useNavigate();
  const [selectedCourse, setSelectedCourse] = useState("");
  const courses = Array.isArray(config.courses) ? config.courses : [];

  function askAssistant(subject) {
    if (subject?.name) {
      navigate(`/chat?course=${encodeURIComponent(subject.name)}`);
      return;
    }
    navigate("/chat");
  }

  function inquire(course) {
    setSelectedCourse(course?.name ?? "");
    scrollToId("contact");
  }

  return (
    <>
      <Hero courses={courses} />
      <About />
      <Courses courses={courses} onAsk={askAssistant} onInquire={inquire} />
      <ChatInvite />
      <ContactSection
        courses={courses}
        selectedCourse={selectedCourse}
        onSelectedCourseChange={setSelectedCourse}
      />
    </>
  );
}
