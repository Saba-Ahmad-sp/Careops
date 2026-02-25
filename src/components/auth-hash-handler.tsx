"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthHashHandler() {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes("access_token")) return;

    // Parse hash fragment: #access_token=...&refresh_token=...&type=...
    const params = new URLSearchParams(hash.substring(1));
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");

    if (!accessToken || !refreshToken) return;

    const supabase = getSupabaseBrowserClient();

    async function handleHash() {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken!,
        refresh_token: refreshToken!,
      });

      if (error) {
        console.error("Failed to set session from hash:", error.message);
        router.push("/login?error=auth_failed");
        return;
      }

      // Clear the hash from the URL
      window.history.replaceState(null, "", window.location.pathname);

      // Redirect to reset-password so staff can set their password
      const type = params.get("type");
      if (type === "recovery" || type === "invite") {
        router.push("/reset-password");
      } else {
        router.push("/dashboard");
      }
    }

    handleHash();
  }, [router]);

  return null;
}
