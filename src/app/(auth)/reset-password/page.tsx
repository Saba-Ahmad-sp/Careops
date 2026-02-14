"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updatePassword } from "@/actions/auth";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});

  async function handleSubmit() {
    const newErrors: typeof errors = {};

    if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    if (password !== confirmPassword) {
      newErrors.confirm = "Passwords do not match";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    const result = await updatePassword(password);

    if (result.error) {
      toast.error(result.error);
      setSubmitting(false);
      return;
    }

    setSuccess(true);
    setSubmitting(false);
  }

  const inputClass = (hasError: boolean) =>
    cn(
      "flex h-11 w-full rounded-lg border bg-zinc-900/80 px-4 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:ring-2 focus:ring-white/20",
      hasError
        ? "border-red-500/70 focus:ring-red-500/30"
        : "border-zinc-800 hover:border-zinc-700"
    );

  if (success) {
    return (
      <div>
        <div className="mb-6 text-center space-y-4">
          <CheckCircle2 className="mx-auto size-16 text-green-500" />
          <h1 className="text-2xl font-bold text-white">Password Updated!</h1>
          <p className="text-sm text-zinc-400">
            Your password has been reset successfully. You can now sign in with your new password.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/login")}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-white">Reset your password</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Enter your new password below
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="new-password" className="text-sm font-medium text-zinc-300">
            New Password
          </label>
          <input
            id="new-password"
            type="password"
            placeholder="Minimum 6 characters"
            className={inputClass(!!errors.password)}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
            }}
          />
          {errors.password && (
            <p className="text-xs text-red-400">{errors.password}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirm-password" className="text-sm font-medium text-zinc-300">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            type="password"
            placeholder="Re-enter your password"
            className={inputClass(!!errors.confirm)}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSubmit();
            }}
          />
          {errors.confirm && (
            <p className="text-xs text-red-400">{errors.confirm}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Reset Password
        </button>
      </div>
    </div>
  );
}
