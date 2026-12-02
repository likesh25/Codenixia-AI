import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Menu, ShieldCheck, X } from "lucide-react";
import { Brand, Button, cn } from "./ui";

const links = [
  { href: "#about", label: "About" },
  { href: "#courses", label: "Courses" },
  { href: "#chatbot", label: "AI Assistant" },
  { href: "#contact", label: "Inquire" },
];

export default function TopNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition duration-300",
        scrolled
          ? "border-b border-line/80 bg-white/92 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur-xl"
          : "border-b border-white/10 bg-ink/20 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a href="#top" aria-label="TechNova Academy home" onClick={() => setOpen(false)}>
          <Brand dark={!scrolled} />
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition",
                scrolled
                  ? "text-slate-600 hover:bg-slate-100 hover:text-ink"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link to="/admin/login">
            <Button variant={scrolled ? "secondary" : "white"} size="sm">
              <ShieldCheck className="h-4 w-4" />
              Admin Portal
            </Button>
          </Link>
          <a href="#chatbot">
            <Button variant={scrolled ? "primary" : "light"} size="sm">
              Ask BizAssist
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-xl transition lg:hidden",
            scrolled ? "bg-slate-100 text-ink" : "bg-white/10 text-white hover:bg-white/15",
          )}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className="border-t border-line bg-white px-4 pb-5 pt-3 shadow-lift lg:hidden"
        >
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link to="/admin/login" onClick={() => setOpen(false)}>
              <Button variant="secondary" size="sm" className="w-full">
                <ShieldCheck className="h-4 w-4" /> Admin
              </Button>
            </Link>
            <a href="#chatbot" onClick={() => setOpen(false)}>
              <Button size="sm" className="w-full">
                Ask AI <ArrowUpRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
