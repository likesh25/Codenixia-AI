import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, ShieldCheck, X } from "lucide-react";
import { Brand, Button, cn } from "./ui";

const links = [
  { to: "/#about", label: "About" },
  { to: "/#courses", label: "Courses" },
  { to: "/#contact", label: "Contact" },
];

export default function TopNav() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const onLanding = location.pathname === "/";
  const solid = !onLanding || scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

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
        solid
          ? "border-b border-line bg-paper/95 backdrop-blur-xl"
          : "border-b border-paper/15 bg-transparent",
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="Codenixia AI home">
          <Brand dark={!solid} />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition",
                solid
                  ? "text-slate-600 hover:bg-white hover:text-ink"
                  : "text-paper/80 hover:bg-paper/10 hover:text-paper",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            to="/admin/login"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition",
              solid
                ? "text-slate-500 hover:bg-white hover:text-ink"
                : "text-paper/65 hover:bg-paper/10 hover:text-paper",
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
          <Link to="/chat">
            <Button variant={solid ? "primary" : "light"} size="sm">
              Ask Codenixia
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-md transition lg:hidden",
            solid
              ? "border border-line bg-white text-ink"
              : "border border-paper/25 bg-paper/10 text-paper",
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
          className="border-t border-line bg-paper px-4 pb-6 pt-4 shadow-soft lg:hidden"
        >
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="border-b border-line py-3 text-sm font-semibold text-slate-700 hover:text-brand-800"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/admin/login"
              onClick={() => setOpen(false)}
              className="border-b border-line py-3 text-sm font-semibold text-slate-500 hover:text-brand-800"
            >
              Admin portal
            </Link>
          </nav>
          <Link to="/chat" onClick={() => setOpen(false)} className="mt-4 block">
            <Button className="w-full">
              Ask Codenixia
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      ) : null}
    </header>
  );
}
