"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormField } from "@/types";

export async function createFormTemplate(input: {
  name: string;
  type: string;
  fields: FormField[];
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { error } = await supabase.from("form_templates").insert({
    workspace_id: profile.workspace_id,
    name: input.name,
    type: input.type,
    fields: input.fields,
  });

  if (error) return { error: error.message };
  return { success: true };
}

export async function deleteFormTemplate(templateId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { data: template } = await supabase
    .from("form_templates")
    .select("workspace_id")
    .eq("id", templateId)
    .single();

  if (template?.workspace_id !== profile.workspace_id) {
    return { error: "Template not found" };
  }

  const { error } = await supabase
    .from("form_templates")
    .delete()
    .eq("id", templateId);

  if (error) return { error: error.message };
  return { success: true };
}

export async function updateFormTemplate(
  templateId: string,
  input: { name: string; type: string; fields: FormField[] }
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { data: template } = await supabase
    .from("form_templates")
    .select("workspace_id")
    .eq("id", templateId)
    .single();

  if (template?.workspace_id !== profile.workspace_id) {
    return { error: "Template not found" };
  }

  const { error } = await supabase
    .from("form_templates")
    .update({
      name: input.name,
      type: input.type,
      fields: input.fields,
    })
    .eq("id", templateId);

  if (error) return { error: error.message };
  return { success: true };
}

export async function getFormTemplatesForWorkspace() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single();

  if (!profile?.workspace_id) return { error: "No workspace found" };

  const { data: templates } = await supabase
    .from("form_templates")
    .select("id, name, type")
    .eq("workspace_id", profile.workspace_id)
    .order("created_at", { ascending: false });

  return { templates: templates ?? [] };
}

export async function getFormTemplatePublic(templateId: string) {
  const supabase = createAdminClient();

  const { data: template, error } = await supabase
    .from("form_templates")
    .select("id, name, type, fields, workspace_id, workspaces:workspace_id(id, name)")
    .eq("id", templateId)
    .single();

  if (error || !template) return { error: "Form not found" };
  return { template };
}

export async function submitPublicForm(
  templateId: string,
  contactInfo: { name: string; email: string; phone?: string },
  formData: Record<string, unknown>
) {
  const supabase = createAdminClient();

  const { data: template } = await supabase
    .from("form_templates")
    .select("id, workspace_id")
    .eq("id", templateId)
    .single();

  if (!template) return { error: "Form not found" };

  // Find or create contact
  let contactId: string;
  const { data: existing } = await supabase
    .from("contacts")
    .select("id")
    .eq("workspace_id", template.workspace_id)
    .eq("email", contactInfo.email)
    .single();

  if (existing) {
    contactId = existing.id;
  } else {
    const { data: newContact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        workspace_id: template.workspace_id,
        name: contactInfo.name,
        email: contactInfo.email,
        phone: contactInfo.phone || null,
        source: "contact_form",
      })
      .select("id")
      .single();

    if (contactError || !newContact) return { error: "Failed to save contact" };
    contactId = newContact.id;
  }

  const { error } = await supabase.from("form_submissions").insert({
    template_id: templateId,
    contact_id: contactId,
    status: "completed",
    data: formData,
    completed_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };
  return { success: true };
}

export async function getFormByToken(token: string) {
  const supabase = createAdminClient();

  const { data: submission, error } = await supabase
    .from("form_submissions")
    .select("*, template:form_templates(*), contact:contacts(name, email)")
    .eq("token", token)
    .single();

  if (error) return { error: "Form not found" };
  return { submission };
}

export async function submitForm(token: string, formData: Record<string, unknown>) {
  const supabase = createAdminClient();

  const { data: submission } = await supabase
    .from("form_submissions")
    .select("id, status")
    .eq("token", token)
    .single();

  if (!submission) return { error: "Form not found" };
  if (submission.status === "completed") return { error: "Form already completed" };

  const { error } = await supabase
    .from("form_submissions")
    .update({
      data: formData,
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", submission.id);

  if (error) return { error: error.message };
  return { success: true };
}
