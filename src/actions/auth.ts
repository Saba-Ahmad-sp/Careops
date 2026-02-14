"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function signUp(formData: {
  fullName: string;
  email: string;
  password: string;
}) {
  const supabase = await createClient();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://careops-omega.vercel.app";

  const { error } = await supabase.auth.signUp({
    email: formData.email,
    password: formData.password,
    options: {
      data: {
        full_name: formData.fullName,
      },
      emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/onboarding");
}

export async function signIn(formData: {
  email: string;
  password: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: formData.email,
    password: formData.password,
  });

  if (error) {
    // Check if the email exists to give a specific error
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    const { data } = await admin.auth.admin.listUsers();
    const emailExists = data?.users?.some(
      (u) => u.email?.toLowerCase() === formData.email.toLowerCase()
    );

    if (!emailExists) {
      return { error: "No account found with this email", field: "email" as const };
    }
    return { error: "Incorrect password", field: "password" as const };
  }

  // Check if user has a workspace
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("workspace_id")
      .eq("id", user.id)
      .single();

    if (!profile?.workspace_id) {
      redirect("/onboarding");
    }

    // Check if workspace is active
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("is_active")
      .eq("id", profile.workspace_id)
      .single();

    if (!workspace?.is_active) {
      redirect("/onboarding");
    }
  }

  redirect("/dashboard");
}

export async function resetPassword(email: string) {
  const supabase = await createClient();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://careops-omega.vercel.app";

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function updatePassword(newPassword: string) {
  const supabase = await createClient();

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
