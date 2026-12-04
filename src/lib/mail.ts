import nodemailer from "nodemailer";

export type OtpPurpose = "verify" | "reset";

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || !process.env.MAIL_FROM) {
    throw new Error("Email settings are missing in the environment variables");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // port 587 uses STARTTLS, so secure stays false
    auth: { user, pass },
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendOtpEmail(
  to: string,
  code: string,
  purpose: OtpPurpose
) {
  const isVerify = purpose === "verify";
  const subject = isVerify
    ? "Verify your email for Interview Prep Hub"
    : "Reset your Interview Prep Hub password";
  const intro = isVerify
    ? "Use this code to verify your email address:"
    : "Use this code to reset your password:";

  const text = `${intro} ${code}\n\nThe code expires in 10 minutes. If you did not request it, you can ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto">
      <h2>Interview Prep Hub</h2>
      <p>${intro}</p>
      <p style="font-size:32px;letter-spacing:6px;font-weight:bold">${code}</p>
      <p style="color:#666">The code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>`;

  await getTransport().sendMail({
    from: `Interview Prep Hub <${process.env.MAIL_FROM}>`,
    to,
    subject,
    text,
    html,
  });
}

// Sent after a password reset, so the owner notices if it was not them
export async function sendPasswordChangedEmail(to: string, name: string) {
  const subject = "Your Interview Prep Hub password was changed";
  const text = `Hi ${name},\n\nThe password for your Interview Prep Hub account was just changed.\n\nIf this was you, no action is needed. If it was not you, open the login page, choose "Forgot password?" and set a new password right away.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto">
      <h2>Interview Prep Hub</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>The password for your account was just changed.</p>
      <p>If this was you, no action is needed.</p>
      <p style="color:#b00020"><strong>If it was not you,</strong> open the login page, choose "Forgot password?" and set a new password right away.</p>
    </div>`;

  await getTransport().sendMail({
    from: `Interview Prep Hub <${process.env.MAIL_FROM}>`,
    to,
    subject,
    text,
    html,
  });
}