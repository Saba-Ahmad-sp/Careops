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

  // Create user account with a random password (they'll set their own via recovery link)
  const admin = createAdminClient();
  const randomPassword = crypto.randomUUID() + "Aa1!";

  const { data: newUser, error: createError } =
    await admin.auth.admin.createUser({
      email: input.email,
      password: randomPassword,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });

  if (createError) {
    if (createError.message.includes("already been registered")) {
      return { error: "A user with this email already exists" };
    }
    return { error: createError.message };
  }

  // Update the profile with workspace + permissions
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

  // Generate a recovery (password reset) link — uses PKCE flow, works with existing /auth/callback
  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "recovery",
      email: input.email,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
      },
    });

  if (linkError) {
    return { error: linkError.message };
  }

  const inviteLink = linkData.properties.action_link;
  sendStaffInvitation({
    to: input.email,
    staffName: input.fullName,
    businessName,
    inviteLink,
  }).catch(() => {});

  return { success: true };
}

export async function resendStaffInvite(staffId: string) {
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
    return { error: "Only workspace owners can resend invites" };
  }

  // Get staff profile
  const { data: staffProfile } = await supabase
    .from("profiles")
    .select("workspace_id, full_name")
    .eq("id", staffId)
    .single();

  if (!staffProfile || staffProfile.workspace_id !== profile.workspace_id) {
    return { error: "Staff member not found in your workspace" };
  }

  // Get the staff member's email from auth
  const admin = createAdminClient();
  const { data: authUser, error: authError } =
    await admin.auth.admin.getUserById(staffId);

  if (authError || !authUser?.user?.email) {
    return { error: "Could not find staff email" };
  }

  // Get workspace name
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("name")
    .eq("id", profile.workspace_id)
    .single();

  const businessName = workspace?.name ?? "CareOps";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://careops-omega.vercel.app";

  // Generate a new recovery link
  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "recovery",
      email: authUser.user.email,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
      },
    });

  if (linkError) {
    return { error: linkError.message };
  }

  const inviteLink = linkData.properties.action_link;
  sendStaffInvitation({
    to: authUser.user.email,
    staffName: staffProfile.full_name ?? "Team Member",
    businessName,
    inviteLink,
  }).catch(() => {});

  return { success: true };
}

export async function getStaffWithStatus() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized", staff: [] };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace", staff: [] };

  // Get all staff profiles in this workspace
  const { data: staffProfiles, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("workspace_id", profile.workspace_id)
    .order("created_at", { ascending: true });

  if (error) return { error: error.message, staff: [] };

  // Get auth user data to determine invite status
  const admin = createAdminClient();
  const { data: authData } = await admin.auth.admin.listUsers();
  const authUsers = authData?.users ?? [];

  // Build a map of user id -> last_sign_in_at
  const authMap = new Map<string, { lastSignIn: string | null; email: string | null }>();
  for (const u of authUsers) {
    authMap.set(u.id, {
      lastSignIn: u.last_sign_in_at ?? null,
      email: u.email ?? null,
    });
  }

  // Enrich profiles with status
  const enriched = (staffProfiles ?? []).map((p) => {
    const auth = authMap.get(p.id);
    return {
      ...p,
      email: auth?.email ?? null,
      invite_status: p.role === "owner"
        ? ("active" as const)
        : auth?.lastSignIn
          ? ("active" as const)
          : ("pending" as const),
    };
  });

  return { staff: enriched };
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

  // Delete profile from DB and auth user completely
  const admin = createAdminClient();
  await admin.from("profiles").delete().eq("id", staffId);
  await admin.auth.admin.deleteUser(staffId);

  return { success: true };
}
