import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Mail,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Alert, Button, Field, Input, SectionHeading, Select, Textarea } from "../components/ui";
import { api } from "../lib/api";

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  interested_course: "",
  message: "",
};

function validate(payload) {
  const errors = {};
  if (!payload.full_name || payload.full_name.trim().length < 2) {
    errors.full_name = "Please enter your full name (at least 2 characters).";
  }
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(payload.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  const digits = payload.phone.replace(/\D/g, "");
  if (!payload.phone.trim() || digits.length < 7 || digits.length > 15) {
    errors.phone = "Please enter a valid phone number (7 to 15 digits).";
  }
  if (!payload.interested_course) {
    errors.interested_course = "Please select a course of interest.";
  }
  if (!payload.message || payload.message.trim().length < 5) {
    errors.message = "Please share a brief message (at least 5 characters).";
  }
  return errors;
}

const assurances = [
  {
    icon: CheckCircle2,
    title: "Structured course guidance",
    description: "Receive program details tailored to your background and learning goals.",
  },
  {
    icon: ShieldCheck,
    title: "Protected lead processing",
    description: "Validated submissions are stored securely and trigger immediate team alerts.",
  },
  {
    icon: Mail,
    title: "Fast admissions follow-up",
    description: "Our team receives an automated notification with your inquiry details.",
  },
];

export default function ContactSection({ courses, selectedCourse, onSelectedCourseChange }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!selectedCourse) return;
    setForm((current) => ({ ...current, interested_course: selectedCourse }));
    setErrors((current) => ({ ...current, interested_course: undefined }));
  }, [selectedCourse]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === "interested_course") onSelectedCourseChange(value);
    if (result) setResult(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const clientErrors = validate(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setResult({
        tone: "danger",
        title: "Please check your inquiry details.",
        detail: "The highlighted fields need attention.",
      });
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const data = await api.submitLead({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        interested_course: form.interested_course,
        message: form.message.trim(),
      });

      setResult({
        tone: "success",
        title: data.message || "Your inquiry has been submitted.",
        detail: data.email_sent
          ? `Reference #${data.lead_id}. Our admissions team has been notified by email.`
          : data.notification_warning
            ? `Reference #${data.lead_id}. ${data.notification_warning}`
            : `Reference #${data.lead_id}. Your details are saved in our database.`,
      });
      setForm(emptyForm);
      setErrors({});
      onSelectedCourseChange("");
    } catch (error) {
      const serverErrors = error.data?.errors ?? {};
      setErrors(serverErrors);
      setResult({
        tone: error.status === 409 ? "warning" : "danger",
        title: error.message || "Unable to submit your inquiry.",
        detail:
          error.status === 409
            ? "Your previous submission has already been saved."
            : error.status === 429
              ? "Please wait a moment before trying again."
              : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="relative bg-mist py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeading
              align="left"
              eyebrow="Admissions & lead capture"
              title="Connect with TechNova Academy"
              description="Ready to take the next step or want an admissions advisor to reach out? Share your details and preferred program. Your inquiry is saved securely and routed to our team."
            />

            <div className="mt-8 space-y-4">
              {assurances.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-line shadow-sm">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex items-center gap-3 rounded-xl border border-line bg-white p-4 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-cyan-500 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-ink">AI + human admissions support</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Instant answers, followed by a personal admissions response.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-5 shadow-lift sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-ink">Course inquiry form</h3>
                <p className="mt-1 text-xs text-slate-500">All fields marked with * are required.</p>
              </div>
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 sm:inline-flex">
                <ShieldCheck className="h-3 w-3" />
                Secure
              </span>
            </div>

            <form onSubmit={handleSubmit} className="mt-6" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="full_name" error={errors.full_name} required>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="full_name"
                      name="full_name"
                      autoComplete="name"
                      placeholder="Jane Doe"
                      maxLength={100}
                      value={form.full_name}
                      invalid={Boolean(errors.full_name)}
                      onChange={(event) => updateField("full_name", event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </Field>

                <Field label="Email address" htmlFor="email" error={errors.email} required>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="jane@example.com"
                      maxLength={150}
                      value={form.email}
                      invalid={Boolean(errors.email)}
                      onChange={(event) => updateField("email", event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </Field>

                <Field label="Phone number" htmlFor="phone" error={errors.phone} required>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 555 234 5678"
                      maxLength={25}
                      value={form.phone}
                      invalid={Boolean(errors.phone)}
                      onChange={(event) => updateField("phone", event.target.value)}
                      className="pl-10"
                    />
                  </div>
                </Field>

                <Field label="Interested course" htmlFor="interested_course" error={errors.interested_course} required>
                  <div className="relative">
                    <Select
                      id="interested_course"
                      name="interested_course"
                      value={form.interested_course}
                      invalid={Boolean(errors.interested_course)}
                      onChange={(event) => updateField("interested_course", event.target.value)}
                    >
                      <option value="">Select a program...</option>
                      {courses.map((course) => (
                        <option key={course.name} value={course.name}>
                          {course.name} ({course.duration})
                        </option>
                      ))}
                    </Select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Message" htmlFor="message" error={errors.message} required>
                    <div className="relative">
                      <MessageSquareText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <Textarea
                        id="message"
                        name="message"
                        rows={4}
                        maxLength={2000}
                        placeholder="Share your learning goals, experience level, or questions..."
                        value={form.message}
                        invalid={Boolean(errors.message)}
                        onChange={(event) => updateField("message", event.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </Field>
                </div>
              </div>

              <Button type="submit" size="lg" loading={submitting} className="mt-5 w-full">
                {submitting ? "Submitting inquiry..." : "Submit inquiry"}
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>

              {result ? (
                <Alert tone={result.tone} title={result.title} className="mt-4">
                  {result.detail}
                </Alert>
              ) : null}

              <p className="mt-4 text-center text-[11px] leading-5 text-slate-400">
                By submitting, you agree that TechNova Academy may contact you about the selected
                program. This is a fictional demo environment.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
