import { useState } from "react";
import { useApp } from "../context/AppContext";
import Hero from "../sections/Hero";
import About from "../sections/About";
import Courses from "../sections/Courses";
import ChatSection from "../sections/ChatSection";
import ContactSection from "../sections/ContactSection";

function scrollToId(id) {
  const node = document.getElementById(id);
  if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function LandingPage() {
  const { config } = useApp();
  const [selectedCourse, setSelectedCourse] = useState("");
  const [chatSeed, setChatSeed] = useState(null);

  function askAssistant(subject) {
    const prompt =
      typeof subject === "string"
        ? subject
        : `Tell me what I will learn in ${subject.name} (${subject.duration}), and who it is best suited for.`;
    setChatSeed({ id: Date.now(), prompt });
    scrollToId("chatbot");
  }

  function inquire(course) {
    setSelectedCourse(course?.name ?? "");
    scrollToId("contact");
  }

  return (
    <>
      <Hero courses={config.courses} onAsk={askAssistant} onExplore={() => scrollToId("courses")} />
      <About />
      <Courses courses={config.courses} onAsk={askAssistant} onInquire={inquire} />
      <ChatSection seed={chatSeed} />
      <ContactSection
        courses={config.courses}
        selectedCourse={selectedCourse}
        onSelectedCourseChange={setSelectedCourse}
      />
    </>
  );
}
