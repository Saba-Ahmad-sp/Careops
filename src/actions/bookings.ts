"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendBookingConfirmation } from "@/lib/email";

export async function createPublicBooking(data: {
  workspace_id: string;
  booking_type_id: string;
  name: string;
  email: string;
  phone?: string;
  date: string;
  start_time: string;
  end_time: string;
}) {
  const supabase = createAdminClient();

  // Check if contact already exists
  let contactId: string;
  const { data: existingContact } = await supabase
    .from("contacts")
    .select("id")
    .eq("workspace_id", data.workspace_id)
    .eq("email", data.email)
    .single();

  if (existingContact) {
    contactId = existingContact.id;
  } else {
    // Create new contact
    const { data: newContact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        workspace_id: data.workspace_id,
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        source: "booking",
      })
      .select()
      .single();

    if (contactError) return { error: contactError.message };
    contactId = newContact.id;
  }

  // Create booking
  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .insert({
      workspace_id: data.workspace_id,
      contact_id: contactId,
      booking_type_id: data.booking_type_id,
      date: data.date,
      start_time: data.start_time,
      end_time: data.end_time,
      status: "confirmed",
    })
    .select()
    .single();

  if (bookingError) return { error: bookingError.message };

  // Create conversation for the booking
  const { data: conversation } = await supabase
    .from("conversations")
    .insert({
      workspace_id: data.workspace_id,
      contact_id: contactId,
      status: "open",
    })
    .select()
    .single();

  if (conversation) {
    // Get booking type and workspace info
    const [btResult, wsResult] = await Promise.all([
      supabase
        .from("booking_types")
        .select("name, location")
        .eq("id", data.booking_type_id)
        .single(),
      supabase
        .from("workspaces")
        .select("name")
        .eq("id", data.workspace_id)
        .single(),
    ]);

    await supabase.from("messages").insert({
      conversation_id: conversation.id,
      sender_type: "system",
      channel: "system",
      content: `Booking confirmed! ${data.name} booked "${btResult.data?.name}" on ${data.date} at ${data.start_time}. Location: ${btResult.data?.location ?? "TBD"}`,
    });

    // Auto-send intake form if linked
    const { data: intakeTemplate } = await supabase
      .from("form_templates")
      .select("id")
      .eq("workspace_id", data.workspace_id)
      .eq("type", "intake")
      .limit(1)
      .single();

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001";
    const calendarUrl = `${appUrl}/api/calendar/${booking.id}`;

    if (intakeTemplate) {
      const { data: submission } = await supabase
        .from("form_submissions")
        .insert({
          template_id: intakeTemplate.id,
          contact_id: contactId,
          booking_id: booking.id,
          status: "pending",
          due_at: new Date(
            new Date(data.date).getTime() - 24 * 60 * 60 * 1000
          ).toISOString(),
        })
        .select("token")
        .single();

      // Send booking confirmation email with form link (non-blocking)
      const formUrl = submission
        ? `${appUrl}/form/${submission.token}`
        : undefined;

      sendBookingConfirmation({
        to: data.email,
        clientName: data.name,
        businessName: wsResult.data?.name ?? "Business",
        serviceName: btResult.data?.name ?? "Service",
        date: data.date,
        time: data.start_time,
        location: btResult.data?.location ?? null,
        formUrl,
        calendarUrl,
      }).catch(() => {});
    } else {
      // Send booking confirmation email without form link (non-blocking)
      sendBookingConfirmation({
        to: data.email,
        clientName: data.name,
        businessName: wsResult.data?.name ?? "Business",
        serviceName: btResult.data?.name ?? "Service",
        date: data.date,
        time: data.start_time,
        location: btResult.data?.location ?? null,
        calendarUrl,
      }).catch(() => {});
    }
  }

  return { success: true, bookingId: booking.id };
}

export async function updateBookingStatus(
  bookingId: string,
  status: "confirmed" | "completed" | "no_show" | "cancelled"
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ status })
    .eq("id", bookingId);

  if (error) return { error: error.message };
  return { success: true };
}
