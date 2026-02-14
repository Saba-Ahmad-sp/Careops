import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateICS } from "@/lib/calendar";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const { bookingId } = await params;
  const supabase = createAdminClient();

  const { data: booking, error } = await supabase
    .from("bookings")
    .select(
      "date, start_time, end_time, contact:contacts(name), booking_type:booking_types(name, location), workspace:workspaces(name)"
    )
    .eq("id", bookingId)
    .single();

  if (error || !booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const contact = booking.contact as unknown as { name: string } | null;
  const bookingType = booking.booking_type as unknown as { name: string; location: string | null } | null;
  const workspace = booking.workspace as unknown as { name: string } | null;

  const icsContent = generateICS({
    date: booking.date,
    start_time: booking.start_time,
    end_time: booking.end_time,
    serviceName: bookingType?.name ?? "Appointment",
    businessName: workspace?.name ?? "Business",
    location: bookingType?.location,
    contactName: contact?.name,
  });

  return new NextResponse(icsContent, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="appointment.ics"`,
    },
  });
}
