import { useEffect, useId } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MailCheck,
  MailWarning,
  Settings2,
  X,
} from "lucide-react";

export function cn(...values) {
  return values.filter(Boolean).join(" ");
}

const buttonVariants = {
  primary:
    "bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700 focus-visible:outline-brand-600",
  dark: "bg-ink text-white shadow-sm hover:bg-ink-soft focus-visible:outline-ink",
  secondary:
    "bg-white text-ink border border-line shadow-sm hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-brand-600",
  outline:
    "border border-line bg-transparent text-ink hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-brand-600",
  ghost: "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-ink",
  danger:
    "bg-rose-600 text-white shadow-sm shadow-rose-700/20 hover:bg-rose-700 focus-visible:outline-rose-600",
  warning:
    "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 focus-visible:outline-amber-500",
  light:
    "bg-white text-brand-700 shadow-sm hover:bg-brand-50 focus-visible:outline-white",
  white:
    "bg-white/10 text-white border border-white/20 backdrop-blur hover:bg-white/15 focus-visible:outline-white",
};

const buttonSizes = {
  sm: "h-9 px-3 text-xs",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-sm",
  icon: "h-9 w-9",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  loading = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55",
        buttonVariants[variant] ?? buttonVariants.primary,
        buttonSizes[size] ?? buttonSizes.md,
        className,
      )}
      {...props}
      disabled={loading || props.disabled}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Badge({ tone = "slate", className, children }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    blue: "bg-brand-50 text-brand-700 ring-brand-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
    cyan: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        tones[tone] ?? tones.slate,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  if (status === "sent") {
    return (
      <Badge tone="green">
        <MailCheck className="h-3 w-3" /> Sent
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge tone="rose">
        <MailWarning className="h-3 w-3" /> Failed
      </Badge>
    );
  }
  if (status === "not_configured") {
    return (
      <Badge tone="amber">
        <Settings2 className="h-3 w-3" /> Not configured
      </Badge>
    );
  }
  return <Badge tone="slate">{status || "Pending"}</Badge>;
}

export function Brand({ dark = false, compact = false, subtitle }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src="/static/images/logo.svg"
        alt=""
        width="40"
        height="40"
        className={cn(
          "rounded-xl shadow-sm",
          compact ? "h-8 w-8" : "h-10 w-10",
          dark ? "ring-1 ring-white/20" : "",
        )}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-bold tracking-[-0.03em]",
            compact ? "text-sm" : "text-[15px]",
            dark ? "text-white" : "text-ink",
          )}
        >
          TechNova Academy
        </span>
        <span
          className={cn(
            "mt-1 text-[10px] font-bold uppercase tracking-[0.18em]",
            dark ? "text-brand-300" : "text-brand-600",
          )}
        >
          {subtitle || "BizAssist AI"}
        </span>
      </span>
    </span>
  );
}

export function SectionHeading({ eyebrow, title, description, align = "center", className }) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow ? (
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-brand-600">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-slate-600">{description}</p>
      ) : null}
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, required, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
        {label}
        {required ? <span className="text-rose-500">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid, ...props }) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-slate-50",
        invalid ? "border-rose-300 bg-rose-50/30" : "border-line",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({ className, invalid, children, ...props }) {
  return (
    <select
      className={cn(
        "h-11 w-full appearance-none rounded-xl border bg-white px-3.5 pr-9 text-sm text-ink shadow-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10",
        invalid ? "border-rose-300 bg-rose-50/30" : "border-line",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, invalid, ...props }) {
  return (
    <textarea
      className={cn(
        "w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10",
        invalid ? "border-rose-300 bg-rose-50/30" : "border-line",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Alert({ tone = "info", title, children, icon, className }) {
  const styles = {
    info: "border-brand-200 bg-brand-50 text-brand-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    danger: "border-rose-200 bg-rose-50 text-rose-900",
  };
  const defaultIcon =
    tone === "success" ? (
      <CheckCircle2 className="h-4.5 w-4.5" />
    ) : tone === "warning" || tone === "danger" ? (
      <AlertTriangle className="h-4.5 w-4.5" />
    ) : (
      <AlertTriangle className="h-4.5 w-4.5" />
    );

  return (
    <div
      className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", styles[tone] ?? styles.info, className)}
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
    >
      <span className="mt-0.5 shrink-0">{icon ?? defaultIcon}</span>
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5", "leading-6 opacity-90")}>{children}</div> : null}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = "max-w-2xl" }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-ink/55 backdrop-blur-sm"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-white shadow-lift sm:rounded-2xl",
          width,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/95 px-5 py-4 backdrop-blur">
          <h2 id={titleId} className="font-display text-base font-bold tracking-tight text-ink">
            {title}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(onClose, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const tone =
    toast.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : toast.type === "error"
        ? "border-rose-200 bg-rose-50 text-rose-900"
        : "border-brand-200 bg-brand-50 text-brand-900";

  return (
    <div className="fixed bottom-5 right-5 z-[60] w-[min(92vw,24rem)]">
      <div className={cn("flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lift", tone)}>
        <span className="mt-0.5">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4.5 w-4.5" />
          ) : (
            <AlertTriangle className="h-4.5 w-4.5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{toast.title || (toast.type === "success" ? "Done" : "Something went wrong")}</p>
          {toast.message ? <p className="mt-0.5 leading-5 opacity-90">{toast.message}</p> : null}
        </div>
        <button type="button" onClick={onClose} className="rounded-md p-0.5 opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-200/70", className)} />;
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
