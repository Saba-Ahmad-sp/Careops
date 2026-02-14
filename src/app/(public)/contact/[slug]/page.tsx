"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createPublicContact } from "@/actions/contacts";
import { cn } from "@/lib/utils";
import { Loader2, CheckCircle2, Send } from "lucide-react";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().optional(),
  message: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function PublicContactPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [workspace, setWorkspace] = useState<{ id: string; name: string; address: string | null } | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", message: "" },
  });

  useEffect(() => {
    async function loadWorkspace() {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase
        .from("workspaces")
        .select("id, name, address")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();
      setWorkspace(data);
      setLoading(false);
    }
    loadWorkspace();
  }, [slug]);

  async function onSubmit(data: FormData) {
    if (!workspace) return;
    const result = await createPublicContact({
      workspace_id: workspace.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: data.message,
    });

    if (result.error) {
      toast.error(result.error);
      return;
    }

    setSubmitted(true);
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

  if (!workspace) {
    return (
      <div className="text-center">
        <p className="text-zinc-400">Business not found or not active.</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="text-center space-y-4">
        <CheckCircle2 className="mx-auto size-16 text-green-500" />
        <h2 className="text-2xl font-bold text-white">Thank you!</h2>
        <p className="text-zinc-400">
          Your message has been sent to {workspace.name}. We&apos;ll get back to
          you soon.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-white font-bold text-lg text-black">
          {workspace.name.charAt(0).toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold text-white">{workspace.name}</h1>
        <p className="mt-1 text-sm text-zinc-400">Get in touch with us</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-medium text-zinc-300">
            Full Name <span className="text-red-400">*</span>
          </label>
          <input
            id="name"
            placeholder="John Doe"
            className={inputClass(!!errors.name)}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-red-400">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-zinc-300">
            Email <span className="text-red-400">*</span>
          </label>
          <input
            id="email"
            type="email"
            placeholder="john@example.com"
            className={inputClass(!!errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-sm font-medium text-zinc-300">
            Phone
          </label>
          <input
            id="phone"
            placeholder="+1 (555) 000-0000"
            className={inputClass(false)}
            {...register("phone")}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="message" className="text-sm font-medium text-zinc-300">
            Message
          </label>
          <textarea
            id="message"
            rows={3}
            placeholder="How can we help you?"
            className={cn(
              inputClass(false),
              "h-auto py-3 resize-none"
            )}
            {...register("message")}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {isSubmitting ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Send className="mr-2 size-4" />
          )}
          Send Message
        </button>
      </form>
    </div>
  );
}
