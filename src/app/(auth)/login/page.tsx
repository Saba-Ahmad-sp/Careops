"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { loginSchema, type LoginFormData } from "@/lib/schemas/auth";
import { signIn, resetPassword } from "@/actions/auth";
import { Loader2, ArrowLeft, Shield, User } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSending, setForgotSending] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(data: LoginFormData) {
    const result = await signIn(data);
    if (result?.error) {
      toast.error(result.error);
      if (result.field === "email") {
        setError("email", { message: result.error });
      } else if (result.field === "password") {
        setError("password", { message: result.error });
      }
    }
  }

  async function handleForgotPassword() {
    if (!forgotEmail.trim()) {
      toast.error("Please enter your email");
      return;
    }
    setForgotSending(true);
    const result = await resetPassword(forgotEmail.trim());
    if (result.error) {
      toast.error(result.error);
    } else {
      setForgotSent(true);
    }
    setForgotSending(false);
  }

  const inputClass = (hasError: boolean) =>
    cn(
      "flex h-11 w-full rounded-lg border bg-zinc-900/80 px-4 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:ring-2 focus:ring-white/20",
      hasError
        ? "border-red-500/70 focus:ring-red-500/30"
        : "border-zinc-800 hover:border-zinc-700"
    );

  // Forgot password - email sent confirmation
  if (showForgot && forgotSent) {
    return (
      <div>
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-green-500/20">
            <span className="text-2xl">✉️</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Check your email</h1>
          <p className="mt-2 text-sm text-zinc-400">
            We sent a password reset link to <strong className="text-white">{forgotEmail}</strong>.
            Click the link in the email to reset your password.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForgot(false);
            setForgotSent(false);
            setForgotEmail("");
          }}
          className="flex h-11 w-full items-center justify-center rounded-lg border border-zinc-800 font-medium text-sm text-white transition-colors hover:bg-zinc-900 mt-4"
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to Sign In
        </button>
      </div>
    );
  }

  // Forgot password - enter email
  if (showForgot) {
    return (
      <div>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-white">Forgot password?</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Enter your email and we&apos;ll send you a reset link
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="text-sm font-medium text-zinc-300">
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              placeholder="you@example.com"
              className={inputClass(false)}
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleForgotPassword();
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={forgotSending}
            className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {forgotSending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Send Reset Link
          </button>

          <button
            type="button"
            onClick={() => {
              setShowForgot(false);
              setForgotEmail("");
            }}
            className="flex h-11 w-full items-center justify-center rounded-lg border border-zinc-800 font-medium text-sm text-white transition-colors hover:bg-zinc-900"
          >
            <ArrowLeft className="mr-2 size-4" />
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  // Default login form
  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Sign in to your CareOps account
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-zinc-300">
            Email
          </label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            className={inputClass(!!errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-sm font-medium text-zinc-300"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowForgot(true)}
              className="text-xs text-zinc-400 hover:text-white transition-colors"
            >
              Forgot password?
            </button>
          </div>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            className={inputClass(!!errors.password)}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-red-400">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Sign In
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-white hover:underline underline-offset-4"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
