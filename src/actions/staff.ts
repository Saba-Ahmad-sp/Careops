"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function inviteStaff(input: {
  fullName: string;
  email: string;
  password: string;
  permissions: {
    inbox: boolean;
    bookings: boolean;
    forms: boolean;
    inventory: boolean;
  };
}) {
  const supabase = await createClient();

  // Get current user's workspace
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id || profile.role !== "owner") {
    return { error: "Only workspace owners can add staff" };
  }

  // Create auth user with admin client
  const admin = createAdminClient();
  const { data: newUser, error: createError } =
    await admin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });

  if (createError) {
    if (createError.message.includes("already been registered")) {
      return { error: "A user with this email already exists" };
    }
    return { error: createError.message };
  }

  // Update the auto-created profile with workspace + permissions
  const { error: profileError } = await admin
    .from("profiles")
    .update({
      workspace_id: profile.workspace_id,
      full_name: input.fullName,
      role: "staff",
      permissions: input.permissions,
    })
    .eq("id", newUser.user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  return { success: true };
}

export async function updateStaffPermissions(
  staffId: string,
  permissions: { inbox: boolean; bookings: boolean; forms: boolean; inventory: boolean }
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id || profile.role !== "owner") {
    return { error: "Only workspace owners can edit permissions" };
  }

  const { data: staffProfile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", staffId)
    .single();

  if (!staffProfile || staffProfile.workspace_id !== profile.workspace_id) {
    return { error: "Staff member not found in your workspace" };
  }

  if (staffProfile.role === "owner") {
    return { error: "Cannot edit owner permissions" };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ permissions })
    .eq("id", staffId);

  if (error) return { error: error.message };

  return { success: true };
}

export async function removeStaff(staffId: string) {
  const supabase = await createClient();

  // Get current user's role
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id || profile.role !== "owner") {
    return { error: "Only workspace owners can remove staff" };
  }

  // Prevent removing yourself
  if (staffId === user.id) {
    return { error: "You cannot remove yourself" };
  }

  // Verify the staff member belongs to this workspace
  const { data: staffProfile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", staffId)
    .single();

  if (staffProfile?.workspace_id !== profile.workspace_id) {
    return { error: "Staff member not found in your workspace" };
  }

  // Remove workspace association from profile
  const admin = createAdminClient();
  await admin
    .from("profiles")
    .update({ workspace_id: null })
    .eq("id", staffId);

  // Delete the auth user
  await admin.auth.admin.deleteUser(staffId);

  return { success: true };
}
