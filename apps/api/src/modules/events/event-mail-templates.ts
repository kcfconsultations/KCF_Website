import {
  buildBoundedSubject,
  escapeHtml,
  type RenderedEmail,
} from "../jobs/mail-templates.js";

export function buildEventRegistrationEmail(input: {
  campaignTitle: string;
  fullName: string;
  rollNo: string;
  domain: string;
  yearOfStudy: string;
  shortCode: string;
  qrCid: string;
}): RenderedEmail {
  const safeName = escapeHtml(input.fullName);
  const safeCampaign = escapeHtml(input.campaignTitle);
  const safeRoll = escapeHtml(input.rollNo);
  const safeDomain = escapeHtml(input.domain);
  const safeYear = escapeHtml(input.yearOfStudy);
  const safeCode = escapeHtml(input.shortCode);

  return {
    subject: buildBoundedSubject(
      "Your KCF Recruitment Pass: ",
      `${input.shortCode} (${input.domain})`,
    ),
    text: [
      `Hello ${input.fullName},`,
      "",
      `Your registration for ${input.campaignTitle} is confirmed.`,
      "",
      `Operative Code: ${input.shortCode}`,
      `Roll Number: ${input.rollNo}`,
      `Year of Study: ${input.yearOfStudy}`,
      `Domain: ${input.domain}`,
      "",
      "Show the attached QR code (or your Operative Code above) at the Attendance Desk and during your proctor round for instant check-in.",
      "",
      "Regards,",
      "Katalyst Consulting Forum (KCF KIIT)",
    ].join("\n"),
    html: `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${safeCampaign} Pass</title></head>
<body style="margin:0;padding:24px;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background-color:#09090b;padding:22px 26px;border-bottom:3px solid #dc2626;">
        <p style="margin:0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#f87171;font-weight:700;">KCF KIIT · RECRUITMENT PASS</p>
        <h1 style="margin:6px 0 0 0;font-size:22px;color:#fafafa;font-weight:600;">${safeCampaign}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:26px;">
        <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;">Hello <strong>${safeName}</strong>, your registration is confirmed. Present this QR pass at the attendance desk and proctor terminal for instant check-in.</p>
        <div style="text-align:center;margin:20px 0;padding:20px;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;">
          <img src="cid:${escapeHtml(input.qrCid)}" alt="KCF Recruitment QR Pass" width="210" height="210" style="display:block;margin:0 auto 12px auto;border:1px solid #e4e4e7;border-radius:8px;" />
          <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#71717a;">OPERATIVE CODE</p>
          <p style="margin:4px 0 0 0;font-size:22px;font-weight:700;letter-spacing:0.08em;color:#09090b;font-family:monospace;">${safeCode}</p>
        </div>
        <table role="presentation" width="100%" cellpadding="6" cellspacing="0" border="0" style="font-size:14px;border-top:1px solid #e4e4e7;">
          <tr><td style="color:#71717a;">Roll Number</td><td align="right" style="font-weight:600;">${safeRoll}</td></tr>
          <tr><td style="color:#71717a;">Year of Study</td><td align="right" style="font-weight:600;">${safeYear}</td></tr>
          <tr><td style="color:#71717a;">Selected Domain</td><td align="right" style="font-weight:600;color:#991b1b;">${safeDomain}</td></tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 26px;background-color:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;">
        Katalyst Consulting Forum (KCF KIIT) · KIIT University
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}

export function buildEventNominationInviteEmail(input: {
  campaignTitle: string;
  fullName: string;
  domain: string;
  shortCode: string;
  subject: string;
  message: string;
}): RenderedEmail {
  const safeName = escapeHtml(input.fullName);
  const safeCampaign = escapeHtml(input.campaignTitle);
  const safeDomain = escapeHtml(input.domain);
  const safeCode = escapeHtml(input.shortCode);
  const bodyHtml = input.message
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#27272a;">${escapeHtml(p).replaceAll("\n", "<br />")}</p>`,
    )
    .join("\n");

  return {
    subject: buildBoundedSubject("", input.subject),
    text: [
      `Hello ${input.fullName},`,
      "",
      input.message,
      "",
      `Domain: ${input.domain}`,
      `Operative Code: ${input.shortCode}`,
      "",
      "Regards,",
      "Katalyst Consulting Forum (KCF KIIT)",
    ].join("\n"),
    html: `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${escapeHtml(input.subject)}</title></head>
<body style="margin:0;padding:24px;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background-color:#09090b;padding:22px 26px;border-bottom:3px solid #dc2626;">
        <p style="margin:0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#f87171;font-weight:700;">KCF KIIT · SELECTION NOTICE</p>
        <h1 style="margin:6px 0 0 0;font-size:21px;color:#fafafa;font-weight:600;">${safeCampaign}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:26px;">
        <p style="margin:0 0 14px 0;font-size:15px;">Hello <strong>${safeName}</strong>,</p>
        ${bodyHtml}
        <p style="margin:18px 0 0 0;font-size:13px;color:#52525b;border-top:1px solid #e4e4e7;padding-top:12px;">
          Domain: <strong style="color:#991b1b;">${safeDomain}</strong> &nbsp;·&nbsp; Code: <code>${safeCode}</code>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}
