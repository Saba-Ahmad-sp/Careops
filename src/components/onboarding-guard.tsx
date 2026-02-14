"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSupabase } from "@/hooks/use-supabase";
import { useUser } from "@/hooks/use-user";
import { toast } from "sonner";

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useSupabase();
  const { user, loading } = useUser();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Skip check on onboarding page itself
    if (pathname === "/onboarding") {
      setChecked(true);
      return;
    }

    // Wait for auth to load
    if (loading || !user) return;

    async function checkOnboarding() {
      const { data: profile } = await supabase
        .from("profiles")
        .select("workspace_id")
        .eq("id", user!.id)
        .single();

      if (!profile?.workspace_id) {
        toast.warning("Please complete onboarding to set up your workspace first.");
        router.replace("/onboarding");
        return;
      }

      const { data: workspace } = await supabase
        .from("workspaces")
        .select("is_active")
        .eq("id", profile.workspace_id)
        .single();

      if (!workspace?.is_active) {
        toast.warning("Please complete onboarding before accessing the dashboard.");
        router.replace("/onboarding");
        return;
      }

      setChecked(true);
    }

    checkOnboarding();
  }, [user, loading, pathname, supabase, router]);

  // On onboarding page, always render immediately
  if (pathname === "/onboarding") {
    return <>{children}</>;
  }

  // On other pages, wait until check completes
  if (!checked) return null;

  return <>{children}</>;
}
