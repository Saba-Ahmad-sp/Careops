import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBookingConfirmation, sendFormReminder } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";

  let bookingReminders = 0;
  let formReminders = 0;

  // 1. Booking reminders — tomorrow's confirmed bookings
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const { data: upcomingBookings } = await supabase
    .from("bookings")
    .select(
      "id, date, start_time, end_time, contact:contacts(name, email), booking_type:booking_types(name, location), workspace:workspaces(name)"
    )
    .eq("date", tomorrowStr)
    .eq("status", "confirmed");

  if (upcomingBookings) {
    for (const booking of upcomingBookings) {
      const contact = booking.contact as unknown as { name: string; email: string } | null;
      const bookingType = booking.booking_type as unknown as { name: string; location: string | null } | null;
      const workspace = booking.workspace as unknown as { name: string } | null;

      if (!contact?.email || !workspace?.name) continue;

      const dateFormatted = new Date(booking.date + "T00:00:00").toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });

      const [h, m] = booking.start_time.split(":");
      const hour = parseInt(h, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const display = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      const timeFormatted = `${display}:${m} ${ampm}`;

      await sendBookingConfirmation({
        to: contact.email,
        clientName: contact.name,
        businessName: workspace.name,
        serviceName: bookingType?.name ?? "Appointment",
        date: dateFormatted,
        time: timeFormatted,
        location: bookingType?.location ?? null,
      }).catch(() => {});

      bookingReminders++;
    }
  }

  // 2. Form reminders — pending forms due within 24h
  const in24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  const { data: dueForms } = await supabase
    .from("form_submissions")
    .select(
      "id, token, due_at, contact:contacts(name, email), template:form_templates(name, workspace_id, workspace:workspaces(name))"
    )
    .eq("status", "pending")
    .gt("due_at", now)
    .lt("due_at", in24h);

  if (dueForms) {
    for (const sub of dueForms) {
      const contact = sub.contact as unknown as { name: string; email: string } | null;
      const template = sub.template as unknown as {
        name: string;
        workspace_id: string;
        workspace: { name: string } | null;
      } | null;

      if (!contact?.email || !template?.workspace?.name) continue;

      const dueDate = sub.due_at
        ? new Date(sub.due_at).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          })
        : "Soon";

      await sendFormReminder({
        to: contact.email,
        clientName: contact.name,
        businessName: template.workspace.name,
        formName: template.name,
        formUrl: `${appUrl}/form/${sub.token}`,
        dueDate,
      }).catch(() => {});

      formReminders++;
    }
  }

  return NextResponse.json({
    success: true,
    bookingReminders,
    formReminders,
    timestamp: new Date().toISOString(),
  });
}
