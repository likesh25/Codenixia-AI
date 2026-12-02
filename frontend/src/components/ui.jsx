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
    "bg-brand-800 text-paper border border-brand-800 hover:bg-brand-900 focus-visible:outline-brand-800",
  dark: "bg-ink text-paper border border-ink hover:bg-ink-soft focus-visible:outline-ink",
  secondary:
    "bg-paper text-ink border border-line hover:border-brand-400 hover:bg-white focus-visible:outline-brand-700",
  outline:
    "border border-line bg-transparent text-ink hover:border-brand-500 hover:bg-white focus-visible:outline-brand-700",
  ghost: "bg-transparent text-slate-600 border border-transparent hover:bg-white hover:text-ink",
  danger:
    "bg-rose-800 text-white border border-rose-800 hover:bg-rose-900 focus-visible:outline-rose-800",
  warning:
    "bg-[#f8e8c8] text-marigold-dark border border-[#e7c98d] hover:bg-[#f4ddb0] focus-visible:outline-marigold-dark",
  light:
    "bg-paper text-brand-900 border border-paper hover:bg-white focus-visible:outline-paper",
  white:
    "bg-transparent text-paper border border-paper/35 hover:border-paper/70 hover:bg-paper/10 focus-visible:outline-paper",
};

const buttonSizes = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-sm",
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
        "inline-flex select-none items-center justify-center gap-2 rounded-md font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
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
    slate: "bg-mist text-slate-700 border-line",
    green: "bg-brand-50 text-brand-800 border-brand-200",
    blue: "bg-[#e6f0f3] text-[#245262] border-[#bdd6de]",
    amber: "bg-[#f8e8c8] text-marigold-dark border-[#e7c98d]",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    violet: "bg-[#eee8f4] text-[#5b3f7a] border-[#d8cbe6]",
    cyan: "bg-[#e2f1f4] text-[#1e5665] border-[#b9dce4]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 text-[11px] font-semibold",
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
        src="/static/images/logo.png"
        alt=""
        width="40"
        height="40"
        className={cn(
          "rounded-[3px]",
          compact ? "h-8 w-8" : "h-10 w-10",
          dark ? "ring-1 ring-paper/25" : "ring-1 ring-ink/10",
        )}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-semibold tracking-[-0.02em]",
            compact ? "text-base" : "text-lg",
            dark ? "text-paper" : "text-ink",
          )}
        >
          Codenixia AI
        </span>
        <span
          className={cn(
            "mt-1 text-[10px] font-semibold tracking-[0.08em]",
            dark ? "text-marigold" : "text-marigold-dark",
          )}
        >
          {subtitle || "Codenixia AI"}
        </span>
      </span>
    </span>
  );
}

export function SectionHeading({ eyebrow, title, description, align = "left", className }) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "mb-4 flex items-center gap-3 text-xs font-semibold text-marigold-dark",
            align === "center" && "justify-center",
          )}
        >
          <span className="h-px w-7 bg-marigold" aria-hidden="true" />
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-slate-600 sm:text-[17px]">{description}</p>
      ) : null}
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, required, children }) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700"
      >
        {label}
        {required ? <span className="text-rose-600">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-700" role="alert">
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
        "h-11 w-full rounded-md border bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-mist",
        invalid ? "border-rose-300 bg-rose-50/40" : "border-line",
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
        "h-11 w-full appearance-none rounded-md border bg-white px-3.5 pr-9 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10",
        invalid ? "border-rose-300 bg-rose-50/40" : "border-line",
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
        "w-full resize-y rounded-md border bg-white px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10",
        invalid ? "border-rose-300 bg-rose-50/40" : "border-line",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Alert({ tone = "info", title, children, icon, className }) {
  const styles = {
    info: "border-brand-200 bg-brand-50 text-brand-900 border-l-brand-600",
    success: "border-brand-200 bg-[#eaf3ec] text-brand-900 border-l-brand-600",
    warning: "border-[#e7c98d] bg-[#fbf1dc] text-[#6d470e] border-l-marigold",
    danger: "border-rose-200 bg-rose-50 text-rose-900 border-l-rose-700",
  };
  const defaultIcon =
    tone === "success" ? (
      <CheckCircle2 className="h-4.5 w-4.5" />
    ) : (
      <AlertTriangle className="h-4.5 w-4.5" />
    );

  return (
    <div
      className={cn(
        "flex gap-3 rounded-r-md border border-l-4 px-4 py-3 text-sm",
        styles[tone] ?? styles.info,
        className,
      )}
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
    >
      <span className="mt-0.5 shrink-0">{icon ?? defaultIcon}</span>
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? (
          <div className={cn(title && "mt-0.5", "leading-6 opacity-90")}>{children}</div>
        ) : null}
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
        className="absolute inset-0 cursor-default bg-brand-950/65 backdrop-blur-sm"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-md border border-line bg-paper shadow-[8px_8px_0_rgba(10,36,27,0.18)] sm:rounded-md",
          width,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-paper/95 px-5 py-4 backdrop-blur">
          <h2 id={titleId} className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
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
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const tone =
    toast.type === "success"
      ? "border-brand-200 bg-brand-50 text-brand-900 border-l-brand-700"
      : toast.type === "error"
        ? "border-rose-200 bg-rose-50 text-rose-900 border-l-rose-700"
        : "border-[#e7c98d] bg-[#fbf1dc] text-[#6d470e] border-l-marigold";

  return (
    <div className="fixed bottom-5 right-5 z-[60] w-[min(92vw,24rem)]">
      <div
        className={cn(
          "flex items-start gap-3 rounded-r-md border border-l-4 px-4 py-3 text-sm shadow-lift",
          tone,
        )}
      >
        <span className="mt-0.5">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4.5 w-4.5" />
          ) : (
            <AlertTriangle className="h-4.5 w-4.5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {toast.title || (toast.type === "success" ? "Done" : "Something went wrong")}
          </p>
          {toast.message ? <p className="mt-0.5 leading-5 opacity-90">{toast.message}</p> : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm p-0.5 opacity-70 hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-sm bg-sage/70", className)} />;
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
