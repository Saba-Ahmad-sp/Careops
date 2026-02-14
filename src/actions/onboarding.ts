"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function createWorkspace(data: {
  name: string;
  slug: string;
  address: string;
  timezone: string;
  contact_email: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  // Use admin client to bypass RLS (user has no workspace yet so RLS blocks them)
  const admin = createAdminClient();

  // Check if slug is taken
  const { data: existing } = await admin
    .from("workspaces")
    .select("id")
    .eq("slug", data.slug)
    .single();

  if (existing) return { error: "This URL slug is already taken" };

  // Create workspace
  const { data: workspace, error } = await admin
    .from("workspaces")
    .insert({
      owner_id: user.id,
      name: data.name,
      slug: data.slug,
      address: data.address,
      timezone: data.timezone,
      contact_email: data.contact_email,
      onboarding_step: 2,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  // Link profile to workspace
  await admin
    .from("profiles")
    .update({ workspace_id: workspace.id, role: "owner" })
    .eq("id", user.id);

  return { success: true, workspace };
}

export async function updateOnboardingStep(step: number) {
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
    .update({ onboarding_step: step })
    .eq("id", profile.workspace_id);

  if (error) return { error: error.message };
  return { success: true };
}

export async function saveBookingTypes(
  bookingTypes: {
    name: string;
    duration_minutes: number;
    location: string;
    description?: string;
  }[]
) {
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

  const rows = bookingTypes.map((bt) => ({
    workspace_id: profile.workspace_id,
    ...bt,
  }));

  const { error } = await supabase.from("booking_types").insert(rows);
  if (error) return { error: error.message };

  await supabase
    .from("workspaces")
    .update({ onboarding_step: 5 })
    .eq("id", profile.workspace_id);

  return { success: true };
}

export async function saveAvailability(
  slots: { day_of_week: number; start_time: string; end_time: string }[]
) {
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

  const rows = slots.map((s) => ({
    workspace_id: profile.workspace_id,
    ...s,
  }));

  const { error } = await supabase.from("availability").insert(rows);
  if (error) return { error: error.message };

  return { success: true };
}

export async function saveContactForm(data: {
  form_name: string;
  welcome_message: string;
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

  const { error } = await supabase.from("form_templates").insert({
    workspace_id: profile.workspace_id,
    name: data.form_name,
    type: "contact",
    fields: [
      { id: "name", label: "Full Name", type: "text", required: true },
      { id: "email", label: "Email", type: "email", required: true },
      { id: "phone", label: "Phone", type: "phone", required: false },
      { id: "message", label: "Message", type: "textarea", required: false },
    ],
  });

  if (error) return { error: error.message };

  await supabase
    .from("workspaces")
    .update({ onboarding_step: 4 })
    .eq("id", profile.workspace_id);

  return { success: true };
}

export async function saveIntakeForm(data: {
  form_name: string;
  fields: { label: string; type: string; required: boolean }[];
  linked_booking_type_id?: string;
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

  const fields = data.fields.map((f, i) => ({
    id: `field_${i}`,
    ...f,
  }));

  const { error } = await supabase.from("form_templates").insert({
    workspace_id: profile.workspace_id,
    name: data.form_name,
    type: "intake",
    fields,
    linked_booking_type_id: data.linked_booking_type_id || null,
  });

  if (error) return { error: error.message };

  await supabase
    .from("workspaces")
    .update({ onboarding_step: 6 })
    .eq("id", profile.workspace_id);

  return { success: true };
}

export async function saveInventoryItems(
  items: { name: string; quantity: number; low_threshold: number; unit: string }[]
) {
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

  if (items.length > 0) {
    const rows = items.map((item) => ({
      workspace_id: profile.workspace_id,
      ...item,
    }));

    const { error } = await supabase.from("inventory_items").insert(rows);
    if (error) return { error: error.message };
  }

  await supabase
    .from("workspaces")
    .update({ onboarding_step: 7 })
    .eq("id", profile.workspace_id);

  return { success: true };
}

export async function activateWorkspace() {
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

  // Verify requirements
  const { count: bookingTypeCount } = await supabase
    .from("booking_types")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", profile.workspace_id);

  if (!bookingTypeCount || bookingTypeCount === 0) {
    return { error: "You need at least one booking type" };
  }

  const { count: availabilityCount } = await supabase
    .from("availability")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", profile.workspace_id);

  if (!availabilityCount || availabilityCount === 0) {
    return { error: "You need to set availability" };
  }

  const { error } = await supabase
    .from("workspaces")
    .update({ is_active: true, onboarding_step: 8 })
    .eq("id", profile.workspace_id);

  if (error) return { error: error.message };

  redirect("/dashboard");
}
