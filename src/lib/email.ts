import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

// Shared email wrapper for consistent branding
function emailLayout(businessName: string, content: string) {
  const initial = businessName.charAt(0).toUpperCase();
  const year = new Date().getFullYear();

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">

          <!-- Header: Business Name -->
          <tr>
            <td style="background-color: #18181b; padding: 24px 32px; text-align: center;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                <tr>
                  <td style="background-color: #ffffff; width: 36px; height: 36px; border-radius: 10px; text-align: center; vertical-align: middle; font-weight: 700; font-size: 16px; color: #18181b;">${initial}</td>
                  <td style="padding-left: 12px; font-size: 20px; font-weight: 600; color: #ffffff; letter-spacing: -0.025em;">${businessName}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              ${content}
            </td>
          </tr>

          <!-- Footer: Powered by CareOps -->
          <tr>
            <td style="border-top: 1px solid #e4e4e7; background-color: #fafafa; padding: 24px 32px; text-align: center;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 auto 8px auto;">
                <tr>
                  <td style="font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.08em; padding-bottom: 10px;">Powered by</td>
                </tr>
              </table>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                <tr>
                  <td style="background-color: #18181b; width: 22px; height: 22px; border-radius: 5px; text-align: center; vertical-align: middle; font-weight: 700; font-size: 11px; color: #ffffff;">C</td>
                  <td style="padding-left: 6px; font-size: 13px; font-weight: 600; color: #3f3f46; letter-spacing: -0.01em;">CareOps</td>
                </tr>
              </table>
              <p style="margin: 12px 0 0 0; font-size: 11px; color: #d4d4d8;">&copy; ${year} ${businessName}. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendEmail(businessName: string, to: string, subject: string, html: string) {
  try {
    await transporter.sendMail({
      from: `${businessName} <${process.env.SMTP_EMAIL}>`,
      to,
      subject,
      html,
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { error: "Failed to send email" };
  }
}

export async function sendBookingConfirmation(data: {
  to: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;
  time: string;
  location: string | null;
  formUrl?: string;
  calendarUrl?: string;
}) {
  const content = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align: center; padding-bottom: 8px;">
          <div style="display: inline-block; background-color: #dcfce7; border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px;">&#10003;</div>
        </td>
      </tr>
      <tr>
        <td style="text-align: center; padding-bottom: 24px;">
          <h1 style="margin: 0 0 4px 0; font-size: 22px; font-weight: 700; color: #18181b;">Booking Confirmed</h1>
          <p style="margin: 0; font-size: 14px; color: #71717a;">Your appointment has been scheduled</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #3f3f46; line-height: 1.6;">
      Hi <strong>${data.clientName}</strong>, your appointment with <strong>${data.businessName}</strong> is confirmed.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Service</td>
              <td style="padding: 6px 0; font-size: 14px; color: #18181b; font-weight: 600;">${data.serviceName}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Date</td>
              <td style="padding: 6px 0; font-size: 14px; color: #18181b; font-weight: 600;">${data.date}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Time</td>
              <td style="padding: 6px 0; font-size: 14px; color: #18181b; font-weight: 600;">${data.time}</td>
            </tr>
            ${data.location ? `
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Location</td>
              <td style="padding: 6px 0; font-size: 14px; color: #18181b; font-weight: 600;">${data.location}</td>
            </tr>` : ""}
          </table>
        </td>
      </tr>
    </table>

    ${data.formUrl ? `
    <p style="margin: 0 0 12px 0; font-size: 14px; color: #3f3f46; line-height: 1.5;">
      Please complete your intake form before the appointment:
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
      <tr>
        <td style="background-color: #18181b; border-radius: 8px; text-align: center;">
          <a href="${data.formUrl}" style="display: inline-block; padding: 12px 28px; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; letter-spacing: -0.01em;">Complete Intake Form &rarr;</a>
        </td>
      </tr>
    </table>` : ""}

    ${data.calendarUrl ? `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 8px; text-align: center;">
                <a href="${data.calendarUrl}" style="display: inline-block; padding: 10px 24px; color: #18181b; font-size: 13px; font-weight: 600; text-decoration: none;">&#128197; Add to Calendar</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>` : ""}

    <p style="margin: 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
      Need to reschedule or cancel? Contact ${data.businessName} directly.
    </p>
  `;

  return sendEmail(
    data.businessName,
    data.to,
    `Booking Confirmed - ${data.businessName}`,
    emailLayout(data.businessName, content)
  );
}

export async function sendFormReminder(data: {
  to: string;
  clientName: string;
  businessName: string;
  formName: string;
  formUrl: string;
  dueDate: string;
}) {
  const content = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align: center; padding-bottom: 8px;">
          <div style="display: inline-block; background-color: #fef3c7; border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px;">&#128203;</div>
        </td>
      </tr>
      <tr>
        <td style="text-align: center; padding-bottom: 24px;">
          <h1 style="margin: 0 0 4px 0; font-size: 22px; font-weight: 700; color: #18181b;">Form Reminder</h1>
          <p style="margin: 0; font-size: 14px; color: #71717a;">Action needed before your appointment</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #3f3f46; line-height: 1.6;">
      Hi <strong>${data.clientName}</strong>, <strong>${data.businessName}</strong> is requesting you fill out a form before your visit.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 24px;">
      <tr>
        <td style="padding: 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Form</td>
              <td style="padding: 6px 0; font-size: 14px; color: #18181b; font-weight: 600;">${data.formName}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-size: 13px; color: #71717a; width: 90px; vertical-align: top;">Due by</td>
              <td style="padding: 6px 0; font-size: 14px; color: #dc2626; font-weight: 600;">${data.dueDate}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="background-color: #18181b; border-radius: 8px; text-align: center;">
                <a href="${data.formUrl}" style="display: inline-block; padding: 12px 28px; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; letter-spacing: -0.01em;">Complete Form Now &rarr;</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
      Questions? Contact ${data.businessName} directly.
    </p>
  `;

  return sendEmail(
    data.businessName,
    data.to,
    `Action Required: Please complete your ${data.formName}`,
    emailLayout(data.businessName, content)
  );
}

export async function sendContactWelcome(data: {
  to: string;
  clientName: string;
  businessName: string;
  message?: string;
}) {
  const content = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align: center; padding-bottom: 8px;">
          <div style="display: inline-block; background-color: #dbeafe; border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px;">&#128075;</div>
        </td>
      </tr>
      <tr>
        <td style="text-align: center; padding-bottom: 24px;">
          <h1 style="margin: 0 0 4px 0; font-size: 22px; font-weight: 700; color: #18181b;">We Got Your Message!</h1>
          <p style="margin: 0; font-size: 14px; color: #71717a;">We'll get back to you shortly</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #3f3f46; line-height: 1.6;">
      Hi <strong>${data.clientName}</strong>, thank you for reaching out to <strong>${data.businessName}</strong>. Our team has received your inquiry and will respond as soon as possible.
    </p>

    ${data.message ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
      <tr>
        <td style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; padding: 20px;">
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Your Message</p>
          <p style="margin: 0; font-size: 14px; color: #3f3f46; line-height: 1.6; font-style: italic;">"${data.message}"</p>
        </td>
      </tr>
    </table>` : ""}

    <p style="margin: 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
      You don't need to reply to this email. A member of the ${data.businessName} team will be in touch.
    </p>
  `;

  return sendEmail(
    data.businessName,
    data.to,
    `Thanks for reaching out - ${data.businessName}`,
    emailLayout(data.businessName, content)
  );
}

export async function sendInboxReply(data: {
  to: string;
  clientName: string;
  businessName: string;
  replyContent: string;
}) {
  const content = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align: center; padding-bottom: 8px;">
          <div style="display: inline-block; background-color: #f3e8ff; border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px;">&#128172;</div>
        </td>
      </tr>
      <tr>
        <td style="text-align: center; padding-bottom: 24px;">
          <h1 style="margin: 0 0 4px 0; font-size: 22px; font-weight: 700; color: #18181b;">New Message</h1>
          <p style="margin: 0; font-size: 14px; color: #71717a;">from ${data.businessName}</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #3f3f46; line-height: 1.6;">
      Hi <strong>${data.clientName}</strong>, you have a new message:
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
      <tr>
        <td style="background-color: #18181b; border-radius: 10px; padding: 20px;">
          <p style="margin: 0; font-size: 15px; color: #fafafa; line-height: 1.7; white-space: pre-wrap;">${data.replyContent}</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
      This message was sent by the team at ${data.businessName}. To respond, simply reply to this email or contact them directly.
    </p>
  `;

  return sendEmail(
    data.businessName,
    data.to,
    `New message from ${data.businessName}`,
    emailLayout(data.businessName, content)
  );
}

export async function sendStaffInvitation(data: {
  to: string;
  staffName: string;
  businessName: string;
  inviteLink: string;
}) {
  const content = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align: center; padding-bottom: 8px;">
          <div style="display: inline-block; background-color: #dbeafe; border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px;">&#128100;</div>
        </td>
      </tr>
      <tr>
        <td style="text-align: center; padding-bottom: 24px;">
          <h1 style="margin: 0 0 4px 0; font-size: 22px; font-weight: 700; color: #18181b;">You're Invited!</h1>
          <p style="margin: 0; font-size: 14px; color: #71717a;">Join ${data.businessName} on CareOps</p>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #3f3f46; line-height: 1.6;">
      Hi <strong>${data.staffName}</strong>, you've been invited to join <strong>${data.businessName}</strong> as a staff member on CareOps.
    </p>

    <p style="margin: 0 0 24px 0; font-size: 14px; color: #3f3f46; line-height: 1.5;">
      Click the button below to accept the invitation and set your password:
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="background-color: #18181b; border-radius: 8px; text-align: center;">
                <a href="${data.inviteLink}" style="display: inline-block; padding: 14px 32px; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; letter-spacing: -0.01em;">Accept Invitation &amp; Set Password &rarr;</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
      If you didn't expect this invitation, you can safely ignore this email.
    </p>
  `;

  return sendEmail(
    data.businessName,
    data.to,
    `You're invited to join ${data.businessName} on CareOps`,
    emailLayout(data.businessName, content)
  );
}
