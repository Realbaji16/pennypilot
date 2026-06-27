import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/** Whether real email delivery is configured. Used to gate email-verification enforcement. */
export const isEmailConfigured = !!process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM ?? "PennyPilot <noreply@pennypilot.app>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

interface MailArgs {
  to: string;
  subject: string;
  html: string;
}

/** Sends an email via Resend, or logs to the console when not configured. */
async function send({ to, subject, html }: MailArgs) {
  if (!resend) {
    console.info(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${html}\n`);
    return { id: "dev-log" };
  }
  const { data, error } = await resend.emails.send({ from: FROM, to, subject, html });
  if (error) throw new Error(error.message);
  return data;
}

function layout(title: string, body: string) {
  return `
  <div style="background:#F4F1E9;padding:32px 0;font-family:Georgia,'Times New Roman',serif">
    <div style="max-width:480px;margin:0 auto;background:#FBFAF5;border:1px solid #E6E1D4;border-radius:18px;padding:32px;color:#23211C">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;background:#284E37;color:#F6F2EA;border-radius:50%;font-size:15px">&#9733;</span>
        <span style="font-size:20px;font-weight:600;color:#284E37">PennyPilot</span>
      </div>
      <h2 style="font-size:22px;font-weight:500;margin:16px 0 8px">${title}</h2>
      <div style="font-family:-apple-system,system-ui,sans-serif;font-size:15px;line-height:1.6;color:#4a463d">
        ${body}
      </div>
      <hr style="border:none;border-top:1px solid #E6E1D4;margin:28px 0" />
      <p style="font-family:-apple-system,system-ui,sans-serif;font-size:12px;color:#8a8576">
        A calmer way to think about money. You received this email from PennyPilot.
      </p>
    </div>
  </div>`;
}

const buttonStyle =
  "display:inline-block;background:#284E37;color:#F6F2EA;padding:12px 22px;border-radius:999px;text-decoration:none;font-family:-apple-system,system-ui,sans-serif;font-weight:500";

export async function sendVerificationEmail(email: string, token: string) {
  const link = `${APP_URL}/verify-email?token=${token}`;
  return send({
    to: email,
    subject: "Verify your PennyPilot email",
    html: layout(
      "Confirm your email",
      `<p>Welcome aboard! Click below to verify your email address.</p>
       <p><a href="${link}" style="${buttonStyle}">Verify email</a></p>`,
    ),
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const link = `${APP_URL}/reset-password?token=${token}`;
  return send({
    to: email,
    subject: "Reset your PennyPilot password",
    html: layout(
      "Reset your password",
      `<p>We received a request to reset your password. This link expires in 1 hour.</p>
       <p><a href="${link}" style="${buttonStyle}">Reset password</a></p>`,
    ),
  });
}

export async function sendNotificationEmail(email: string, title: string, message: string) {
  return send({
    to: email,
    subject: title,
    html: layout(title, `<p>${message}</p>`),
  });
}
