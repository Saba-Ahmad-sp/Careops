"use server";

import { createClient } from "@/lib/supabase/server";
import { sendInboxReply } from "@/lib/email";

export async function sendReply(conversationId: string, content: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  // Insert message
  const { error: msgError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_type: "staff",
    sender_id: user.id,
    channel: "email",
    content,
  });

  if (msgError) return { error: msgError.message };

  // Pause automation + update last_message_at
  await supabase
    .from("conversations")
    .update({
      automation_paused: true,
      last_message_at: new Date().toISOString(),
    })
    .eq("id", conversationId);

  // Send email to contact (non-blocking)
  const { data: conversation } = await supabase
    .from("conversations")
    .select("contact_id, workspace_id")
    .eq("id", conversationId)
    .single();

  if (conversation) {
    const [contactRes, wsRes] = await Promise.all([
      supabase
        .from("contacts")
        .select("name, email")
        .eq("id", conversation.contact_id)
        .single(),
      supabase
        .from("workspaces")
        .select("name")
        .eq("id", conversation.workspace_id)
        .single(),
    ]);

    if (contactRes.data?.email) {
      sendInboxReply({
        to: contactRes.data.email,
        clientName: contactRes.data.name ?? "Client",
        businessName: wsRes.data?.name ?? "Business",
        replyContent: content,
      }).catch(() => {});
    }
  }

  return { success: true };
}
