import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.hostinger.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendTransactionalEmail({
  to,
  subject,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
}: {
  to: string | null | undefined;
  subject: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;

  const from = process.env.SMTP_FROM || `Gulzar Books <${process.env.SMTP_USER}>`;
  const siteUrl = process.env.WEBSITE_URL || "http://localhost:3001";

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F3F6FB; padding:32px 16px;">
    <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border-radius:20px; overflow:hidden; border:1px solid #E2E8F0; box-shadow:0 12px 30px rgba(10,102,166,0.08);">
      <div style="height:6px; background:linear-gradient(90deg,#FBB03B,#7AC143,#00AEEF,#D91B5C,#F15A24);"></div>
      <div style="padding:28px 32px;">
        <div style="font-size:20px; font-weight:700; color:#0A66A6; margin-bottom:6px;">Gulzar Books</div>
        <h2 style="margin:0 0 14px; font-size:22px; color:#141414;">${heading}</h2>
        <div style="font-size:14px; line-height:1.65; color:#334155;">${bodyHtml}</div>
        ${
          ctaLabel && ctaUrl
            ? `<div style="margin-top:24px;">
                 <a href="${ctaUrl.startsWith("http") ? ctaUrl : `${siteUrl}${ctaUrl}`}"
                    style="display:inline-block; background:linear-gradient(135deg,#0095D9,#0A66A6); color:#FFFFFF; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:12px;">
                   ${ctaLabel}
                 </a>
               </div>`
            : ""
        }
        <hr style="border:none; border-top:1px solid #E2E8F0; margin:28px 0 16px;" />
        <p style="margin:0; font-size:12px; color:#64748B;">
          Gulzar Books · Quetta · Automated notification from no-reply@safiacademy.org
        </p>
      </div>
    </div>
  </div>`;

  try {
    await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error("Email send failed:", err);
  }
}
