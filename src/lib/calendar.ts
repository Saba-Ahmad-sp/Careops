export function generateICS(booking: {
  date: string;
  start_time: string;
  end_time: string;
  serviceName: string;
  businessName: string;
  location?: string | null;
  contactName?: string;
}) {
  const dtStart = formatDateTime(booking.date, booking.start_time);
  const dtEnd = formatDateTime(booking.date, booking.end_time);
  const uid = `${dtStart}-${booking.serviceName.replace(/\s+/g, "")}@careops`;
  const now = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareOps//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escape(booking.serviceName)} - ${escape(booking.businessName)}`,
    `DESCRIPTION:Appointment with ${escape(booking.businessName)}${booking.contactName ? ` for ${escape(booking.contactName)}` : ""}`,
    booking.location ? `LOCATION:${escape(booking.location)}` : "",
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.filter(Boolean).join("\r\n");
}

function formatDateTime(date: string, time: string): string {
  // date: YYYY-MM-DD, time: HH:MM or HH:MM:SS
  const [y, m, d] = date.split("-");
  const [h, min] = time.split(":");
  return `${y}${m}${d}T${h}${min}00`;
}

function escape(text: string): string {
  return text.replace(/[,;\\]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
}
