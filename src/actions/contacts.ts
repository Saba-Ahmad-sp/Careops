"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendContactWelcome } from "@/lib/email";

export async function createPublicContact(data: {
  workspace_id: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
}) {
  const supabase = createAdminClient();

  // Create contact
  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .insert({
      workspace_id: data.workspace_id,
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      source: "contact_form",
    })
    .select()
    .single();

  if (contactError) return { error: contactError.message };

  // Create conversation
  const { data: conversation, error: convError } = await supabase
    .from("conversations")
    .insert({
      workspace_id: data.workspace_id,
      contact_id: contact.id,
      status: "open",
    })
    .select()
    .single();

  if (convError) return { error: convError.message };

  // Add initial message from contact
  if (data.message) {
    await supabase.from("messages").insert({
      conversation_id: conversation.id,
      sender_type: "contact",
      channel: "email",
      content: data.message,
    });
  }

  // Add automated welcome message
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("name")
    .eq("id", data.workspace_id)
    .single();

  await supabase.from("messages").insert({
    conversation_id: conversation.id,
    sender_type: "system",
    channel: "system",
    content: `Thank you for reaching out to ${workspace?.name ?? "us"}! We've received your inquiry and will get back to you shortly.`,
  });

  // Update last_message_at
  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversation.id);

  // Send welcome email (non-blocking)
  sendContactWelcome({
    to: data.email,
    clientName: data.name,
    businessName: workspace?.name ?? "Business",
    message: data.message,
  }).catch(() => {});

  return { success: true, contactId: contact.id };
}
