"use server";

import { createClient } from "@/lib/supabase/server";

export async function updateWorkspace(data: {
  name?: string;
  address?: string;
  timezone?: string;
  contact_email?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { error } = await supabase
    .from("workspaces")
    .update(data)
    .eq("id", profile.workspace_id);

  if (error) return { error: error.message };
  return { success: true };
}

export async function getWorkspace() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", profile.workspace_id)
    .single();

  if (error) return { error: error.message };
  return { workspace };
}
