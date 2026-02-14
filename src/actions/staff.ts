"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendStaffInvitation } from "@/lib/email";

export async function inviteStaff(input: {
  fullName: string;
  email: string;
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

  // Get workspace name for the email
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("name")
    .eq("id", profile.workspace_id)
    .single();

  const businessName = workspace?.name ?? "CareOps";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://careops-omega.vercel.app";

  // Generate invite link (creates user + returns action link)
  const admin = createAdminClient();
  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "invite",
      email: input.email,
      options: {
        data: { full_name: input.fullName },
        redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
      },
    });

  if (linkError) {
    if (linkError.message.includes("already been registered")) {
      return { error: "A user with this email already exists" };
    }
    return { error: linkError.message };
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
    .eq("id", linkData.user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  // Send branded invitation email with the invite link
  const inviteLink = linkData.properties.action_link;
  sendStaffInvitation({
    to: input.email,
    staffName: input.fullName,
    businessName,
    inviteLink,
  }).catch(() => {});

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
