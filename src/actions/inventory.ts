"use server";

import { createClient } from "@/lib/supabase/server";

export async function addInventoryItem(data: {
  name: string;
  unit: string;
  quantity: number;
  low_threshold: number;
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

  const { error } = await supabase.from("inventory_items").insert({
    workspace_id: profile.workspace_id,
    ...data,
  });

  if (error) return { error: error.message };
  return { success: true };
}

export async function updateInventoryItem(
  itemId: string,
  data: { name?: string; unit?: string; quantity?: number; low_threshold?: number }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update(data)
    .eq("id", itemId);

  if (error) return { error: error.message };
  return { success: true };
}

export async function deleteInventoryItem(itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .delete()
    .eq("id", itemId);

  if (error) return { error: error.message };
  return { success: true };
}
