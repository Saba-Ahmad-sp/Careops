import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createAdminClient();

  // Get all active workspaces
  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id")
    .eq("is_active", true);

  if (!workspaces || workspaces.length === 0) {
    return NextResponse.json({ message: "No active workspaces" });
  }

  let alertsCreated = 0;

  for (const ws of workspaces) {
    const workspaceId = ws.id;

    // 1. Overdue forms — update status and create alert
    const now = new Date().toISOString();
    const { data: overdueForms } = await supabase
      .from("form_submissions")
      .select("id, template_id, contact_id, template:form_templates(name, workspace_id)")
      .eq("status", "pending")
      .lt("due_at", now);

    if (overdueForms) {
      for (const sub of overdueForms) {
        const template = sub.template as unknown as { name: string; workspace_id: string } | null;
        if (template?.workspace_id !== workspaceId) continue;

        // Mark as overdue
        await supabase
          .from("form_submissions")
          .update({ status: "overdue" })
          .eq("id", sub.id);

        // Create alert if not duplicate
        const { data: existing } = await supabase
          .from("alerts")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("type", "overdue_form")
          .eq("link", "/forms")
          .eq("is_read", false)
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.from("alerts").insert({
            workspace_id: workspaceId,
            type: "overdue_form",
            title: `Overdue form: ${template?.name ?? "Form"} is past due`,
            link: "/forms",
            is_read: false,
          });
          alertsCreated++;
        }
      }
    }

    // 2. Low inventory
    const { data: lowItems } = await supabase
      .from("inventory_items")
      .select("id, name, quantity, low_threshold")
      .eq("workspace_id", workspaceId);

    if (lowItems) {
      const critical = lowItems.filter((i) => i.quantity <= i.low_threshold);
      for (const item of critical) {
        const { data: existing } = await supabase
          .from("alerts")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("type", "low_inventory")
          .eq("is_read", false)
          .ilike("title", `%${item.name}%`)
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.from("alerts").insert({
            workspace_id: workspaceId,
            type: "low_inventory",
            title: `Low stock: ${item.name} (${item.quantity} remaining)`,
            link: "/inventory",
            is_read: false,
          });
          alertsCreated++;
        }
      }
    }

    // 3. Unconfirmed bookings (today, past start time, still confirmed)
    const today = new Date().toISOString().split("T")[0];
    const currentTime = new Date().toTimeString().slice(0, 5);
    const { data: pastBookings } = await supabase
      .from("bookings")
      .select("id, start_time, contact:contacts(name)")
      .eq("workspace_id", workspaceId)
      .eq("date", today)
      .eq("status", "confirmed")
      .lt("start_time", currentTime);

    if (pastBookings) {
      for (const booking of pastBookings) {
        const contact = booking.contact as unknown as { name: string } | null;
        const { data: existing } = await supabase
          .from("alerts")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("type", "unconfirmed_booking")
          .eq("is_read", false)
          .ilike("title", `%${contact?.name ?? booking.id}%`)
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.from("alerts").insert({
            workspace_id: workspaceId,
            type: "unconfirmed_booking",
            title: `Booking with ${contact?.name ?? "client"} at ${booking.start_time} needs status update`,
            link: "/bookings",
            is_read: false,
          });
          alertsCreated++;
        }
      }
    }

    // 4. Missed messages (open conversations with unanswered contact messages > 24h)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: staleConversations } = await supabase
      .from("conversations")
      .select("id, contact:contacts(name)")
      .eq("workspace_id", workspaceId)
      .eq("status", "open")
      .lt("last_message_at", oneDayAgo);

    if (staleConversations) {
      for (const conv of staleConversations) {
        // Check if last message was from contact
        const { data: lastMsg } = await supabase
          .from("messages")
          .select("sender_type")
          .eq("conversation_id", conv.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (lastMsg?.sender_type === "contact") {
          const contact = conv.contact as unknown as { name: string } | null;
          const { data: existing } = await supabase
            .from("alerts")
            .select("id")
            .eq("workspace_id", workspaceId)
            .eq("type", "missed_message")
            .eq("is_read", false)
            .ilike("title", `%${contact?.name ?? "client"}%`)
            .limit(1);

          if (!existing || existing.length === 0) {
            await supabase.from("alerts").insert({
              workspace_id: workspaceId,
              type: "missed_message",
              title: `Unanswered message from ${contact?.name ?? "a client"} for over 24h`,
              link: "/inbox",
              is_read: false,
            });
            alertsCreated++;
          }
        }
      }
    }
  }

  return NextResponse.json({
    success: true,
    alertsCreated,
    timestamp: new Date().toISOString(),
  });
}
