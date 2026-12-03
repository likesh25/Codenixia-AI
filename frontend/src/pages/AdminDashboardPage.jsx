import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  Database,
  Inbox,
  Mail,
  MailWarning,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Brand,
  Button,
  Input,
  Modal,
  Select,
  Skeleton,
  StatusBadge,
  Toast,
  cn,
} from "../components/ui";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import CourseManager from "../components/CourseManager";
import { bootstrap } from "../lib/bootstrap";
import { formatDateTime, initials, normalizeStatus } from "../lib/format";

const defaultFilters = { q: "", course: "all", email_status: "all", sort: "newest" };

const courseBarColors = [
  "bg-brand-700",
  "bg-[#3f5d7a]",
  "bg-marigold",
  "bg-[#7d9c8a]",
  "bg-[#9a7b4f]",
];

function KpiCard({ label, value, hint, icon: Icon, tone }) {
  return (
    <article className="border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-ink">
            {value}
          </p>
        </div>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center border", tone)}>
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-slate-500">{hint}</p>
    </article>
  );
}

function LeadDetail({ detail, loading, error, onRetry, retrying }) {
  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (error) {
    return <Alert tone="danger" title="Could not load lead details">{error}</Alert>;
  }
  if (!detail) return null;

  const status = normalizeStatus(detail.email_status);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 border border-line bg-mist p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center bg-brand-800 text-sm font-semibold text-paper">
            {initials(detail.full_name)}
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
              {detail.full_name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Lead #{detail.id} · {formatDateTime(detail.created_at)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone="blue">{detail.interested_course}</Badge>
              <StatusBadge status={status} />
            </div>
          </div>
        </div>
        {status !== "sent" ? (
          <Button variant="warning" size="sm" loading={retrying} onClick={() => onRetry(detail.id)}>
            <MailWarning className="h-4 w-4" />
            Retry email
          </Button>
        ) : null}
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="border border-line bg-white p-3.5">
          <dt className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
            <Mail className="h-3.5 w-3.5" /> Email
          </dt>
          <dd className="mt-1.5 break-all text-sm font-medium text-ink">
            <a className="hover:text-brand-700" href={`mailto:${detail.email}`}>{detail.email}</a>
          </dd>
        </div>
        <div className="border border-line bg-white p-3.5">
          <dt className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
            <Phone className="h-3.5 w-3.5" /> Phone
          </dt>
          <dd className="mt-1.5 text-sm font-medium text-ink">
            <a className="hover:text-brand-700" href={`tel:${detail.phone}`}>{detail.phone}</a>
          </dd>
        </div>
        <div className="border border-line bg-white p-3.5">
          <dt className="text-[10px] font-semibold text-slate-400">Submitted</dt>
          <dd className="mt-1.5 text-sm font-medium text-ink">{formatDateTime(detail.created_at)}</dd>
        </div>
        <div className="border border-line bg-white p-3.5">
          <dt className="text-[10px] font-semibold text-slate-400">Email notification</dt>
          <dd className="mt-1.5 text-sm font-medium text-ink">
            {status === "sent" && detail.email_sent_at
              ? `Sent ${formatDateTime(detail.email_sent_at)}`
              : status === "sent"
                ? "Sent"
                : "Not delivered yet"}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <p className="text-[10px] font-semibold text-slate-400">Message</p>
        <p className="mt-2 whitespace-pre-wrap border border-line border-l-2 border-l-marigold bg-mist p-4 text-sm leading-6 text-slate-700">
          {detail.message}
        </p>
      </div>

      {detail.email_error ? (
        <Alert tone="danger" title="Last email delivery error" className="mt-4">
          <span className="break-words">{detail.email_error}</span>
        </Alert>
      ) : null}
    </div>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { config, updateAdmin, refreshConfig } = useApp();
  const initialData = bootstrap.page === "dashboard" ? bootstrap.dashboard : null;

  const [data, setData] = useState(initialData);
  const [filters, setFilters] = useState(initialData?.filters ?? defaultFilters);
  const [draft, setDraft] = useState(initialData?.filters ?? defaultFilters);
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLead, setDetailLead] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [retryingId, setRetryingId] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState(null);

  const metrics = data?.metrics;
  const leads = data?.leads ?? [];

  const loadDashboard = useCallback(
    async (nextFilters, { quiet = false } = {}) => {
      if (!quiet) setLoading(true);
      setError("");
      try {
        const result = await api.dashboard(nextFilters);
        setData(result);
        setFilters(result.filters ?? nextFilters);
        setDraft(result.filters ?? nextFilters);
      } catch (requestError) {
        if (requestError.status === 401) {
          updateAdmin({ authenticated: false });
          navigate("/admin/login", { replace: true });
          return;
        }
        setError(requestError.message || "Unable to load dashboard data.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigate, updateAdmin],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      if (initialData) return;
      try {
        const session = await api.adminSession();
        if (!active) return;
        if (!session.authenticated) {
          updateAdmin({ authenticated: false });
          navigate("/admin/login", { replace: true });
          return;
        }
        updateAdmin(session.admin);
        await loadDashboard(defaultFilters);
      } catch (requestError) {
        if (!active) return;
        setLoading(false);
        setError(requestError.message || "Unable to verify your session.");
      }
    }

    initialize();
    return () => {
      active = false;
    };
    // Initialize once on mount; filter changes call loadDashboard explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentUsername = data?.admin_username ?? config.admin?.username ?? "admin";
  const emailConfigured = data?.email_configured ?? true;

  const kpis = useMemo(
    () => [
      {
        label: "Total leads",
        value: metrics?.total_leads ?? 0,
        hint: "All stored student inquiries",
        icon: Users,
        tone: "border-brand-200 bg-brand-50 text-brand-700",
      },
      {
        label: "Recent leads (7d)",
        value: metrics?.recent_leads_count ?? 0,
        hint: "Submitted in the past seven days",
        icon: CalendarDays,
        tone: "border-[#c8d6e3] bg-[#e8eef4] text-[#3f5d7a]",
      },
      {
        label: "Chat activity",
        value: metrics?.total_chats_count ?? 0,
        hint: `${metrics?.recent_chats_count ?? 0} exchange(s) in the last 24 hours`,
        icon: MessageSquareText,
        tone: "border-[#bdd6de] bg-[#e6f0f3] text-[#245262]",
      },
      {
        label: "Unsent email alerts",
        value: metrics?.failed_emails_count ?? 0,
        hint: "Failed delivery or email config pending",
        icon: MailWarning,
        tone: "border-[#e7c98d] bg-[#f8e8c8] text-marigold-dark",
      },
    ],
    [metrics],
  );

  function applyFilters(event) {
    event.preventDefault();
    loadDashboard(draft);
  }

  function resetFilters() {
    setDraft(defaultFilters);
    loadDashboard(defaultFilters);
  }

  function refresh() {
    setRefreshing(true);
    loadDashboard(filters, { quiet: true });
  }

  async function openLead(id) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setDetailLead({ id });
    try {
      const result = await api.leadDetail(id);
      setDetailLead(result.lead);
    } catch (requestError) {
      if (requestError.status === 401) {
        navigate("/admin/login", { replace: true });
        return;
      }
      setDetailError(requestError.message || "Unable to load this lead.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function retryEmail(id) {
    setRetryingId(id);
    try {
      const result = await api.retryEmail(id);
      setToast({
        type: result.email_status === "sent" ? "success" : "error",
        title: result.email_status === "sent" ? "Notification sent" : "Email not delivered",
        message: result.message,
      });
      setDetailLead((current) => (current?.id === id ? result.lead ?? current : current));
      await loadDashboard(filters, { quiet: true });
    } catch (requestError) {
      if (requestError.status === 401) {
        navigate("/admin/login", { replace: true });
        return;
      }
      setToast({
        type: "error",
        title: "Retry failed",
        message: requestError.message || "Could not retry the email notification.",
      });
    } finally {
      setRetryingId(null);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      // Refresh CSRF from the server session before posting logout.
      try {
        await api.adminSession();
      } catch {
        // If session check fails, still attempt logout and clear local admin state.
      }
      await api.adminLogout();
    } catch (requestError) {
      if (requestError.status !== 401) {
        setToast({
          type: "error",
          title: "Sign-out issue",
          message: requestError.message || "Could not sign out.",
        });
      }
    } finally {
      updateAdmin({ authenticated: false, username: null });
      navigate("/admin/login", { replace: true });
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-mist">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[4.5rem] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/admin/dashboard" aria-label="Admin dashboard home">
            <Brand subtitle="Admissions desk" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 border border-line bg-paper px-3 py-2 text-xs font-semibold text-slate-600 sm:inline-flex">
              <span className="flex h-5 w-5 items-center justify-center bg-brand-800 text-[9px] font-semibold text-paper">
                {initials(currentUsername)}
              </span>
              {currentUsername}
            </span>
            <Button variant="secondary" size="sm" onClick={() => navigate("/")}>
              <ArrowUpRight className="h-4 w-4" />
              <span className="hidden sm:inline">Public site</span>
            </Button>
            <Button variant="danger" size="sm" loading={loggingOut} onClick={handleLogout}>
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2.5 text-xs font-medium text-marigold-dark">
              <span className="h-px w-6 bg-marigold" aria-hidden="true" />
              Admissions desk
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
              Leads dashboard
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Review inquiries, track course demand, and monitor AI chat activity.
            </p>
          </div>
          <Button variant="secondary" size="sm" loading={refreshing} onClick={refresh}>
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            Refresh data
          </Button>
        </div>

        {!emailConfigured ? (
          <Alert
            tone="warning"
            title="Email automation is not configured"
            className="mt-5"
            icon={<AlertTriangle className="h-4.5 w-4.5" />}
          >
            Leads are captured and stored in Neon Postgres, but email notifications cannot be sent until
            valid <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">RESEND_API_KEY</code>,{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">SENDER_EMAIL</code>, and{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">ADMIN_EMAIL</code> are set.
          </Alert>
        ) : null}

        {error ? (
          <Alert
            tone="danger"
            title="Dashboard data could not be loaded"
            className="mt-5"
            icon={<AlertTriangle className="h-4.5 w-4.5" />}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadDashboard(filters)}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          </Alert>
        ) : null}

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} value={loading && !data ? "…" : kpi.value} />
          ))}
        </div>

        <div className="mt-5">
          <CourseManager
            onChanged={async () => {
              await refreshConfig();
              await loadDashboard(filters, { quiet: true });
            }}
          />
        </div>

        <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <section className="min-w-0 border border-line bg-white">
            <div className="border-b border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
                    Submitted leads
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Showing {leads.length} matching lead{leads.length === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 border border-line bg-paper px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                  <Database className="h-3 w-3" /> Neon Postgres
                </span>
              </div>

              <form onSubmit={applyFilters} className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={draft.q}
                    onChange={(event) => setDraft((current) => ({ ...current, q: event.target.value }))}
                    placeholder="Search name, email, phone..."
                    aria-label="Search leads"
                    className="h-9 pl-9 text-xs"
                  />
                </div>

                <div className="relative">
                  <Select
                    value={draft.course}
                    onChange={(event) => setDraft((current) => ({ ...current, course: event.target.value }))}
                    aria-label="Filter by course"
                    className="h-9 text-xs"
                  >
                    <option value="all">All courses</option>
                    {config.courses.map((course) => (
                      <option key={course.name} value={course.name}>{course.name}</option>
                    ))}
                  </Select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="relative">
                  <Select
                    value={draft.email_status}
                    onChange={(event) => setDraft((current) => ({ ...current, email_status: event.target.value }))}
                    aria-label="Filter by email status"
                    className="h-9 text-xs"
                  >
                    <option value="all">All email status</option>
                    <option value="sent">Sent</option>
                    <option value="failed">Failed</option>
                    <option value="not_configured">Not configured</option>
                  </Select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="relative">
                  <Select
                    value={draft.sort}
                    onChange={(event) => setDraft((current) => ({ ...current, sort: event.target.value }))}
                    aria-label="Sort leads"
                    className="h-9 text-xs"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name_asc">Name A–Z</option>
                    <option value="name_desc">Name Z–A</option>
                  </Select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                  <Button type="submit" size="sm" loading={loading} className="h-9 flex-1 lg:flex-none">
                    Apply
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="h-9" onClick={resetFilters}>
                    Reset
                  </Button>
                </div>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-line bg-mist/70 text-[10px] font-semibold text-slate-400">
                    <th className="px-4 py-3 sm:px-5">Name</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="hidden px-4 py-3 2xl:table-cell">Message</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right sm:px-5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loading && !data ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <tr key={index}>
                        <td colSpan={7} className="px-5 py-3">
                          <Skeleton className="h-9 w-full" />
                        </td>
                      </tr>
                    ))
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-16 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center border border-line bg-mist text-slate-400">
                          <Inbox className="h-6 w-6" />
                        </span>
                        <p className="mt-3 font-display text-lg font-semibold text-ink">No leads found</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Try adjusting your search or filters, or reset to view all inquiries.
                        </p>
                        <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                          Reset filters
                        </Button>
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const status = normalizeStatus(lead.email_status);
                      return (
                        <tr key={lead.id} className="group transition hover:bg-brand-50/35">
                          <td className="whitespace-nowrap px-4 py-3 sm:px-5">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-brand-50 text-[10px] font-semibold text-brand-700">
                                {initials(lead.full_name)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-ink">{lead.full_name}</p>
                                <p className="text-[10px] text-slate-400">#{lead.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="max-w-[12rem] truncate text-xs text-slate-600" title={lead.email}>{lead.email}</p>
                            <p className="text-[10px] text-slate-400">{lead.phone}</p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="blue" className="max-w-[13rem] truncate">{lead.interested_course}</Badge>
                          </td>
                          <td className="hidden max-w-[15rem] px-4 py-3 2xl:table-cell">
                            <p className="truncate text-xs text-slate-500" title={lead.message}>{lead.message}</p>
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={status} /></td>
                          <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-500">
                            {formatDateTime(lead.created_at)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button variant="outline" size="sm" className="h-8 px-2.5 text-[11px]" onClick={() => openLead(lead.id)}>
                                View
                              </Button>
                              {status !== "sent" ? (
                                <Button
                                  variant="warning"
                                  size="sm"
                                  className="h-8 px-2.5 text-[11px]"
                                  loading={retryingId === lead.id}
                                  onClick={() => retryEmail(lead.id)}
                                  title="Retry email notification"
                                >
                                  Retry
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="border border-line bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
                  Course-wise leads
                </h2>
                <span className="text-[10px] font-medium text-slate-400">Distribution</span>
              </div>
              <div className="mt-5 space-y-4">
                {(metrics?.course_breakdown ?? []).map((item, index) => (
                  <div key={item.name}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
                      <span className="truncate font-medium text-slate-600">{item.name}</span>
                      <span className="shrink-0 text-slate-400">{item.count} · {item.percentage}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden bg-mist">
                      <div
                        className={cn("h-full transition-all duration-500", courseBarColors[index % courseBarColors.length])}
                        style={{ width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="border border-line bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
                  Recent AI chat activity
                </h2>
                <span className="border border-line bg-mist px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  {metrics?.total_chats_count ?? 0} total
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {metrics?.recent_chats?.length ? (
                  metrics.recent_chats.map((chat) => (
                    <article key={chat.id} className="border border-line border-l-2 border-l-marigold bg-mist/60 p-3">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <Badge tone={chat.status === "fallback" ? "amber" : "blue"} className="px-2 py-0.5 text-[9px]">
                          {chat.status}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-[9px] text-slate-400">
                          <Clock3 className="h-3 w-3" />
                          {formatDateTime(chat.created_at)}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] font-semibold leading-5 text-slate-700" title={chat.user_message}>
                        Q: {chat.user_message}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500" title={chat.assistant_response}>
                        A: {chat.assistant_response}
                      </p>
                    </article>
                  ))
                ) : (
                  <div className="border border-dashed border-line px-4 py-8 text-center">
                    <MessageSquareText className="mx-auto h-6 w-6 text-slate-300" />
                    <p className="mt-2 text-xs text-slate-500">No chatbot conversations recorded yet.</p>
                  </div>
                )}
              </div>
            </section>

            <section className="border border-brand-800 bg-brand-800 p-5 text-paper">
              <div className="flex items-center gap-2 text-marigold">
                <ShieldCheck className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Protected workspace</h2>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-paper/65">
                Session authentication, CSRF validation, and rate limiting protect every admin action.
                Sign out when you are finished.
              </p>
            </section>
          </aside>
        </div>
      </main>

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailLead?.full_name ? `Lead #${detailLead.id}` : "Lead details"}
      >
        <LeadDetail
          detail={detailLead}
          loading={detailLoading}
          error={detailError}
          onRetry={retryEmail}
          retrying={retryingId === detailLead?.id}
        />
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
