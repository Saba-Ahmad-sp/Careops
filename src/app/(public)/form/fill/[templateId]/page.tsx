"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  getFormTemplatePublic,
  submitPublicForm,
} from "@/actions/forms";
import type { FormField } from "@/types";
import { cn } from "@/lib/utils";
import { Loader2, CheckCircle2, FileText } from "lucide-react";

interface TemplateData {
  id: string;
  name: string;
  type: string;
  fields: FormField[];
  workspaces: { id: string; name: string } | null;
}

export default function PublicFormFillPage() {
  const params = useParams();
  const templateId = params.templateId as string;

  const [template, setTemplate] = useState<TemplateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Contact info
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  // Form field values
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    async function load() {
      const result = await getFormTemplatePublic(templateId);
      if ("error" in result) {
        setError(result.error ?? "Form not found");
      } else if (result.template) {
        setTemplate(result.template as unknown as TemplateData);
      }
      setLoading(false);
    }
    load();
  }, [templateId]);

  function updateField(fieldId: string, value: unknown) {
    setFormValues((prev) => ({ ...prev, [fieldId]: value }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  }

  async function handleSubmit() {
    if (!template) return;

    const newErrors: Record<string, string> = {};

    // Validate contact info
    if (!contactName.trim()) newErrors["__name"] = "Name is required";
    if (!contactEmail.trim()) newErrors["__email"] = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
      newErrors["__email"] = "Please enter a valid email";

    // Validate required template fields
    for (const field of template.fields) {
      if (field.required) {
        const val = formValues[field.id];
        if (!val || (typeof val === "string" && !val.trim())) {
          newErrors[field.id] = `${field.label} is required`;
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      toast.error("Please fill in all required fields");
      return;
    }

    setSubmitting(true);
    const result = await submitPublicForm(
      templateId,
      {
        name: contactName.trim(),
        email: contactEmail.trim(),
        phone: contactPhone.trim() || undefined,
      },
      formValues
    );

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

  if (error || !template) {
    return (
      <div className="text-center">
        <p className="text-zinc-400">
          {error ?? "Form not found or is no longer available."}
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
          Thank you, {contactName}. Your responses have been saved.
        </p>
      </div>
    );
  }

  const workspaceName = template.workspaces?.name ?? "Business";

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-white font-bold text-lg text-black">
          {workspaceName.charAt(0).toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <FileText className="size-6" />
          {template.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          {workspaceName} &mdash;{" "}
          {template.type.charAt(0).toUpperCase() + template.type.slice(1)} Form
        </p>
      </div>

      <div className="space-y-4">
        {/* Contact Info Section */}
        <div className="rounded-lg border border-zinc-800 p-4 space-y-4">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Your Information
          </p>

          <div className="space-y-1.5">
            <label htmlFor="c-name" className="text-sm font-medium text-zinc-300">
              Full Name <span className="text-red-400">*</span>
            </label>
            <input
              id="c-name"
              placeholder="John Doe"
              className={inputClass(!!fieldErrors["__name"])}
              value={contactName}
              onChange={(e) => {
                setContactName(e.target.value);
                if (fieldErrors["__name"])
                  setFieldErrors((p) => { const n = { ...p }; delete n["__name"]; return n; });
              }}
            />
            {fieldErrors["__name"] && (
              <p className="text-xs text-red-400">{fieldErrors["__name"]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-email" className="text-sm font-medium text-zinc-300">
              Email <span className="text-red-400">*</span>
            </label>
            <input
              id="c-email"
              type="email"
              placeholder="john@example.com"
              className={inputClass(!!fieldErrors["__email"])}
              value={contactEmail}
              onChange={(e) => {
                setContactEmail(e.target.value);
                if (fieldErrors["__email"])
                  setFieldErrors((p) => { const n = { ...p }; delete n["__email"]; return n; });
              }}
            />
            {fieldErrors["__email"] && (
              <p className="text-xs text-red-400">{fieldErrors["__email"]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-phone" className="text-sm font-medium text-zinc-300">
              Phone
            </label>
            <input
              id="c-phone"
              placeholder="+1 (555) 000-0000"
              className={inputClass(false)}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </div>
        </div>

        {/* Template Fields */}
        {template.fields.map((field) => {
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
                  <span
                    className={cn(
                      "text-sm font-medium",
                      hasError ? "text-red-400" : "text-zinc-300"
                    )}
                  >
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
                  <option value="" className="bg-zinc-900 text-zinc-500">
                    Select...
                  </option>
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
