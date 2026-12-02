import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { Alert, Badge, Button, Field, Input, Textarea } from "./ui";

const emptyForm = {
  name: "",
  duration: "4 weeks",
  level: "Any level",
  summary: "",
  highlights: "",
  sort_order: "0",
  is_active: true,
};

function formFromCourse(course) {
  return {
    name: course.name ?? "",
    duration: course.duration ?? "",
    level: course.level ?? "",
    summary: course.summary ?? "",
    highlights: Array.isArray(course.highlights) ? course.highlights.join("\n") : "",
    sort_order: String(course.sort_order ?? 0),
    is_active: Boolean(course.is_active),
  };
}

export default function CourseManager({ onChanged }) {
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.adminCourses();
      setCourses(data.courses ?? []);
    } catch (requestError) {
      setError(requestError.message || "Could not load courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEdit(course) {
    setEditingId(course.id);
    setForm(formFromCourse(course));
    setNotice("");
    setError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setNotice("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      highlights: form.highlights.split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
      sort_order: Number(form.sort_order || 0),
    };
    try {
      if (editingId) {
        await api.updateCourse(editingId, payload);
        setNotice("Course updated.");
      } else {
        await api.createCourse(payload);
        setNotice("Course added.");
      }
      cancelEdit();
      await loadCourses();
      await onChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Could not save course.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(course) {
    if (!window.confirm(`Delete "${course.name}"?`)) return;
    setDeletingId(course.id);
    setError("");
    setNotice("");
    try {
      await api.deleteCourse(course.id);
      if (editingId === course.id) cancelEdit();
      setNotice("Course deleted.");
      await loadCourses();
      await onChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Could not delete course.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">Course management</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Add, edit, hide, reorder, or delete dynamic courses stored in Postgres.
          </p>
        </div>
        <Badge tone="green">{courses.length} total</Badge>
      </div>

      {notice ? <Alert tone="success" title="Courses updated" className="mt-4">{notice}</Alert> : null}
      {error ? <Alert tone="danger" title="Course error" className="mt-4">{error}</Alert> : null}

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Course name" htmlFor="course-name" required>
          <Input id="course-name" value={form.name} onChange={(e) => updateField("name", e.target.value)} required />
        </Field>
        <Field label="Duration" htmlFor="course-duration" required>
          <Input id="course-duration" value={form.duration} onChange={(e) => updateField("duration", e.target.value)} required />
        </Field>
        <Field label="Level" htmlFor="course-level" required>
          <Input id="course-level" value={form.level} onChange={(e) => updateField("level", e.target.value)} required />
        </Field>
        <Field label="Sort order" htmlFor="course-sort-order">
          <Input id="course-sort-order" type="number" value={form.sort_order} onChange={(e) => updateField("sort_order", e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Summary" htmlFor="course-summary" required>
            <Textarea id="course-summary" rows={3} value={form.summary} onChange={(e) => updateField("summary", e.target.value)} required />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Highlights" htmlFor="course-highlights" hint="One per line or comma-separated">
            <Textarea id="course-highlights" rows={3} value={form.highlights} onChange={(e) => updateField("highlights", e.target.value)} />
          </Field>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2">
          <input type="checkbox" checked={form.is_active} onChange={(e) => updateField("is_active", e.target.checked)} />
          Visible in UI + lead validation + AI catalog
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" size="sm" loading={submitting}>
            {editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? "Update course" : "Add course"}
          </Button>
          {editingId ? <Button type="button" variant="secondary" size="sm" onClick={cancelEdit}>Cancel</Button> : null}
        </div>
      </form>

      <div className="mt-5 border-t border-line pt-4">
        {loading ? <p className="text-sm text-slate-500">Loading courses…</p> : null}
        {!loading && courses.length === 0 ? <p className="text-sm text-slate-500">No courses in database.</p> : null}
        <ul className="divide-y divide-line">
          {courses.map((course) => (
            <li key={course.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-ink">{course.name}</p>
                <p className="text-xs text-slate-500">
                  {course.duration} · {course.level} · order {course.sort_order} · {course.is_active ? "active" : "hidden"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => startEdit(course)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button type="button" variant="danger" size="sm" loading={deletingId === course.id} onClick={() => handleDelete(course)}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
