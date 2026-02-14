"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { getFormByToken, submitForm } from "@/actions/forms";
import type { FormField } from "@/types";
import { cn } from "@/lib/utils";
import { Loader2, CheckCircle2, FileText } from "lucide-react";

interface SubmissionData {
  id: string;
  status: string;
  template: {
    name: string;
    fields: FormField[];
  };
  contact: {
    name: string;
    email: string;
  };
}

export default function PublicFormPage() {
  const params = useParams();
  const token = params.token as string;

  const [submission, setSubmission] = useState<SubmissionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const result = await getFormByToken(token);
      if ("error" in result) {
        setError(result.error ?? "Form not found");
      } else if (result.submission) {
        const sub = result.submission as SubmissionData;
        setSubmission(sub);
        if (sub.status === "completed") {
          setSubmitted(true);
        }
      }
      setLoading(false);
    }
    load();
  }, [token]);

  function updateField(fieldId: string, value: unknown) {
    setFormValues((prev) => ({ ...prev, [fieldId]: value }));
    // Clear error when user types
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  }

  async function handleSubmit() {
    if (!submission) return;

    // Validate required fields
    const newErrors: Record<string, string> = {};
    const requiredFields = submission.template.fields.filter((f) => f.required);
    for (const field of requiredFields) {
      const val = formValues[field.id];
      if (!val || (typeof val === "string" && !val.trim())) {
        newErrors[field.id] = `${field.label} is required`;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      toast.error("Please fill in all required fields");
      return;
    }

    setSubmitting(true);
    const result = await submitForm(token, formValues);

    if ("error" in result && result.error) {
      toast.error(result.error);
      setSubmitting(false);
      return;
    }

    setSubmitted(true);
    setSubmitting(false);
  }

  const inputClass = (hasError: boolean) =>
    cn(
      "flex h-11 w-full rounded-lg border bg-zinc-900/80 px-4 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:ring-2 focus:ring-white/20",
      hasError
        ? "border-red-500/70 focus:ring-red-500/30"
        : "border-zinc-800 hover:border-zinc-700"
    );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="text-center">
        <p className="text-zinc-400">
          {error ?? "Form not found or has expired."}
        </p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="text-center space-y-4">
        <CheckCircle2 className="mx-auto size-16 text-green-500" />
        <h2 className="text-2xl font-bold text-white">Form Submitted!</h2>
        <p className="text-zinc-400">
          Thank you, {submission.contact.name}. Your responses have been saved.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <FileText className="size-6" />
          {submission.template.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Hi {submission.contact.name}, please complete this form
        </p>
      </div>

      <div className="space-y-4">
        {submission.template.fields.map((field) => {
          const hasError = !!fieldErrors[field.id];

          return (
            <div key={field.id} className="space-y-1.5">
              {field.type !== "checkbox" && (
                <label htmlFor={field.id} className="text-sm font-medium text-zinc-300">
                  {field.label}
                  {field.required && <span className="text-red-400"> *</span>}
                </label>
              )}

              {field.type === "text" && (
                <input
                  id={field.id}
                  className={inputClass(hasError)}
                  value={(formValues[field.id] as string) ?? ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                />
              )}

              {field.type === "email" && (
                <input
                  id={field.id}
                  type="email"
                  className={inputClass(hasError)}
                  value={(formValues[field.id] as string) ?? ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                />
              )}

              {field.type === "phone" && (
                <input
                  id={field.id}
                  type="tel"
                  className={inputClass(hasError)}
                  value={(formValues[field.id] as string) ?? ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                />
              )}

              {field.type === "textarea" && (
                <textarea
                  id={field.id}
                  rows={3}
                  className={cn(inputClass(hasError), "h-auto py-3 resize-none")}
                  value={(formValues[field.id] as string) ?? ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                />
              )}

              {field.type === "checkbox" && (
                <label
                  htmlFor={field.id}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <input
                    id={field.id}
                    type="checkbox"
                    checked={!!formValues[field.id]}
                    onChange={(e) => updateField(field.id, e.target.checked)}
                    className="size-4 rounded border-zinc-700 bg-zinc-900/80 text-white accent-white"
                  />
                  <span className={cn(
                    "text-sm font-medium",
                    hasError ? "text-red-400" : "text-zinc-300"
                  )}>
                    {field.label}
                    {field.required && <span className="text-red-400"> *</span>}
                  </span>
                </label>
              )}

              {field.type === "select" && field.options && (
                <select
                  id={field.id}
                  value={(formValues[field.id] as string) ?? ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                  className={inputClass(hasError)}
                >
                  <option value="" className="bg-zinc-900 text-zinc-500">Select...</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt} className="bg-zinc-900 text-white">
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {hasError && (
                <p className="text-xs text-red-400">{fieldErrors[field.id]}</p>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {submitting ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <FileText className="mr-2 size-4" />
          )}
          Submit Form
        </button>
      </div>
    </div>
  );
}
