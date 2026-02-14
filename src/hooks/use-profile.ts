"use client";

import { useEffect, useState } from "react";
import { useSupabase } from "@/hooks/use-supabase";
import { useUser } from "@/hooks/use-user";
import type { Profile } from "@/types";

type ProfileData = {
  role: Profile["role"];
  permissions: Profile["permissions"];
  fullName: string | null;
  workspaceName: string | null;
};

const defaultPermissions: Profile["permissions"] = {
  inbox: true,
  bookings: true,
  forms: true,
  inventory: true,
};

export function useProfile() {
  const supabase = useSupabase();
  const { user } = useUser();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function load() {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, role, permissions, workspace_id")
        .eq("id", user!.id)
        .single();

      if (!data) {
        setLoading(false);
        return;
      }

      let workspaceName: string | null = null;
      if (data.workspace_id) {
        const { data: ws } = await supabase
          .from("workspaces")
          .select("name")
          .eq("id", data.workspace_id)
          .single();
        workspaceName = ws?.name ?? null;
      }

      setProfile({
        role: data.role,
        permissions: data.permissions ?? defaultPermissions,
        fullName: data.full_name,
        workspaceName,
      });
      setLoading(false);
    }

    load();
  }, [user, supabase]);

  /**
   * Check whether the current user can access a given route.
   * Owners see everything. Staff see dashboard, contacts, settings always,
   * plus routes matching their permissions. Staff page is owner-only.
   */
  function canAccess(href: string): boolean {
    if (!profile) return false;
    if (profile.role === "owner") return true;

    // Always visible for staff
    if (["/dashboard", "/contacts"].includes(href)) return true;

    // Owner-only pages
    if (["/staff", "/settings"].includes(href)) return false;

    // Permission-gated pages
    const permMap: Record<string, keyof Profile["permissions"]> = {
      "/inbox": "inbox",
      "/bookings": "bookings",
      "/forms": "forms",
      "/inventory": "inventory",
    };

    const key = permMap[href];
    if (key) return profile.permissions[key] === true;

    return true;
  }

  return { profile, loading, canAccess };
}
