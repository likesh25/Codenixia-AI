import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Database,
  Eye,
  EyeOff,
  LockKeyhole,
  MailCheck,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { bootstrap } from "../lib/bootstrap";
import { Alert, Brand, Button, Field, Input } from "../components/ui";

const highlights = [
  { icon: Bot, text: "Monitor AI course-advising activity" },
  { icon: Database, text: "Search and filter every captured lead" },
  { icon: MailCheck, text: "Retry failed admissions notifications" },
];

export default function AdminLoginPage() {
  const { config, updateAdmin } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(bootstrap.login_error || "");
  const [loading, setLoading] = useState(false);

  if (config.admin?.authenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.adminLogin(form);
      updateAdmin(data.admin ?? { authenticated: true, username: form.username });
      navigate("/admin/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-mist lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-ink px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-14">
        <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 top-16 h-80 w-80 rounded-full bg-brand-600/25 blur-[110px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" aria-hidden="true" />

        <div className="relative">
          <Link to="/" className="inline-flex">
            <Brand dark />
          </Link>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-300/20 bg-brand-500/10 px-3 py-1.5 text-[11px] font-semibold text-brand-200">
            <Sparkles className="h-3.5 w-3.5" />
            Admin operations console
          </span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-[-0.04em]">
            Every inquiry captured. Every follow-up visible.
          </h1>
          <p className="mt-5 text-sm leading-7 text-slate-300">
            Sign in to review student inquiries, course demand, chatbot activity, and email
            delivery status from one protected dashboard.
          </p>

          <ul className="mt-8 space-y-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3 text-sm text-slate-300">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                    <Icon className="h-4 w-4 text-brand-300" />
                  </span>
                  {item.text}
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Protected by session authentication, CSRF validation, and sliding-window rate limiting.
        </p>
      </section>

      <section className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Brand />
            </Link>
            <Link to="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" /> Site
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-lift sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold tracking-[-0.03em] text-ink">
              Admin sign in
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Authenticate to access submitted leads, email status, and chatbot metrics.
            </p>

            {error ? (
              <Alert tone="danger" title="Sign-in failed" className="mt-5">
                {error}
              </Alert>
            ) : null}

            {!config.admin?.configured ? (
              <Alert tone="warning" title="Configuration required" className="mt-5">
                Set <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">ADMIN_PASSWORD</code> or{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">ADMIN_PASSWORD_HASH</code> in
                the environment before signing in.
              </Alert>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Field label="Username" htmlFor="username" required>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="username"
                    name="username"
                    autoComplete="username"
                    placeholder="admin"
                    value={form.username}
                    onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                    className="pl-10"
                    autoFocus
                    required
                  />
                </div>
              </Field>

              <Field label="Password" htmlFor="password" required>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                    className="pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Button
                type="submit"
                loading={loading}
                disabled={!config.admin?.configured}
                className="w-full"
                size="lg"
              >
                {loading ? "Signing in..." : "Sign in to dashboard"}
                {!loading ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
            </form>
          </div>

          <div className="mt-6 text-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to TechNova Academy website
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
