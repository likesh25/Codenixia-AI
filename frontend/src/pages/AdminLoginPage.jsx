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
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-pine px-10 py-12 text-paper lg:flex lg:flex-col lg:justify-between xl:px-14">
        <div className="pointer-events-none absolute inset-0 bg-contour-dark opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full border border-marigold/20"
          aria-hidden="true"
        />

        <div className="relative">
          <Link to="/" className="inline-flex">
            <Brand dark />
          </Link>
        </div>

        <div className="relative max-w-lg">
          <p className="flex items-center gap-3 text-sm font-medium text-marigold">
            <span className="h-px w-8 bg-marigold" aria-hidden="true" />
            Admissions desk
          </p>
          <h1 className="mt-5 font-display text-[2.75rem] font-semibold leading-[1.03] tracking-[-0.035em] xl:text-5xl">
            Every inquiry captured. Every follow-up visible.
          </h1>
          <p className="mt-5 text-sm leading-7 text-paper/65">
            Sign in to review student inquiries, course demand, chatbot activity, and email delivery
            status from one protected workspace.
          </p>

          <ul className="mt-9 divide-y divide-paper/15 border-y border-paper/15">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3 py-3 text-sm text-paper/75">
                  <span className="flex h-8 w-8 items-center justify-center border border-paper/20 bg-paper/10">
                    <Icon className="h-4 w-4 text-marigold" />
                  </span>
                  {item.text}
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs leading-5 text-paper/40">
          Session authentication, CSRF validation, and sliding-window rate limiting protect every
          action.
        </p>
      </section>

      <section className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Brand />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Site
            </Link>
          </div>

          <div className="border border-line bg-white shadow-[7px_7px_0_rgba(18,59,46,0.09)]">
            <div className="border-b border-line bg-mist/70 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-brand-200 bg-brand-50 text-brand-700">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                    Admin sign in
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">Protected admissions workspace.</p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-7">
              <p className="text-sm leading-6 text-slate-600">
                Authenticate to access submitted leads, email status, and chatbot metrics.
              </p>

              {error ? (
                <Alert tone="danger" title="Sign-in failed" className="mt-5">
                  {error}
                </Alert>
              ) : null}

              {!config.admin?.configured ? (
                <Alert tone="warning" title="Configuration required" className="mt-5">
                  Set{" "}
                  <code className="bg-[#f8e8c8] px-1 py-0.5 text-[11px]">ADMIN_PASSWORD</code> or{" "}
                  <code className="bg-[#f8e8c8] px-1 py-0.5 text-[11px]">ADMIN_PASSWORD_HASH</code>{" "}
                  in the environment before signing in.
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
                      onChange={(event) =>
                        setForm((current) => ({ ...current, username: event.target.value }))
                      }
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
                      onChange={(event) =>
                        setForm((current) => ({ ...current, password: event.target.value }))
                      }
                      className="pl-10 pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center border border-transparent text-slate-400 transition hover:border-line hover:bg-mist hover:text-slate-600"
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
          </div>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Codenixia AI
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
