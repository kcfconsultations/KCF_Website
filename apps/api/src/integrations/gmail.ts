import { z } from "zod";

export type MailAttachment = {
  cid: string;
  filename: string;
  contentType: string;
  content: Buffer;
};

export type MailMessage = {
  id: string;
  date: Date;
  to: string[];
  replyTo?: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: MailAttachment[];
};
type GmailSettings = {
  GMAIL_CLIENT_ID: string;
  GMAIL_CLIENT_SECRET: string;
  GMAIL_REFRESH_TOKEN: string;
  GMAIL_SENDER_EMAIL: string;
};

// Only these locally authored messages may be persisted in the jobs screen.
// Provider responses can contain private data and must never be logged there.
export class MailDeliveryError extends Error {
  constructor(
    message: string,
    public retryable = true,
    public retryAfterSeconds = 0,
  ) {
    super(message);
  }
}

const address = z
  .string()
  .email()
  .max(254)
  .regex(/^[\x21-\x7e]+$/);
function encodeBase64Lines(content: string) {
  const encoded = Buffer.from(
    content.replace(/\r\n|\r|\n/g, "\r\n"),
  ).toString("base64");
  return encoded.match(/.{1,76}/g)?.join("\r\n") ?? "";
}

// RFC 2045 §6.7 Quoted-Printable encoding (max 76 chars per line, CRLF line endings).
// Keeps HTML & text parts transparent to spam filters instead of base64-obfuscated.
function encodeQuotedPrintable(content: string): string {
  const normalized = content.replace(/\r\n|\r|\n/g, "\r\n");
  const lines = normalized.split("\r\n");
  const encodedLines: string[] = [];

  for (const line of lines) {
    const bytes = Buffer.from(line, "utf8");
    let current = "";
    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i];
      const isLast = i === bytes.length - 1;
      const isSafeLiteral =
        (byte >= 33 && byte <= 60) ||
        (byte >= 62 && byte <= 126) ||
        (!isLast && (byte === 9 || byte === 32));
      const token = isSafeLiteral
        ? String.fromCharCode(byte)
        : `=${byte.toString(16).toUpperCase().padStart(2, "0")}`;

      if (current.length + token.length > 75) {
        encodedLines.push(`${current}=`);
        current = token;
      } else {
        current += token;
      }
    }
    encodedLines.push(current);
  }

  return encodedLines.join("\r\n");
}

function encodeSubjectHeader(subject: string): string {
  // Keep pure printable ASCII subjects unencoded (RFC 5322) to avoid
  // unnecessary base64-subject spam penalties; fold UTF-8 words only when needed.
  if (/^[\x20-\x7e]+$/.test(subject)) {
    return subject;
  }
  const chars = Array.from(subject);
  const words: string[] = [];
  for (let i = 0; i < chars.length; i += 10) {
    words.push(
      `=?UTF-8?B?${Buffer.from(chars.slice(i, i + 10).join("")).toString("base64")}?=`,
    );
  }
  return words.join("\r\n ");
}

export function encodeMessage(sender: string, mail: MailMessage) {
  if (
    !address.safeParse(sender).success ||
    mail.to.length < 1 ||
    mail.to.length > 10 ||
    mail.to.some((to) => !address.safeParse(to).success) ||
    (mail.replyTo !== undefined && !address.safeParse(mail.replyTo).success) ||
    !/^[a-zA-Z0-9-]{1,100}$/.test(mail.id) ||
    /[\r\n]/.test(mail.subject) ||
    !mail.subject ||
    mail.subject.length > 240 ||
    !Number.isFinite(mail.date.getTime())
  )
    throw new MailDeliveryError("Email message has invalid headers", false);

  const baseHeaders = [
    `From: KCF Consulting <${sender}>`,
    `To: ${mail.to.join(",\r\n ")}`,
    ...(mail.replyTo ? [`Reply-To: ${mail.replyTo}`] : []),
    `Subject: ${encodeSubjectHeader(mail.subject)}`,
    `Date: ${mail.date.toUTCString()}`,
    `Message-ID: <kcf-${mail.id}@${sender.split("@")[1]}>`,
    "MIME-Version: 1.0",
  ];

  if (mail.html) {
    // Deterministic boundary keeps encodeMessage idempotent for retries and tests.
    const altBoundary = `kcf-alt-${mail.id}`;
    const textPart = encodeQuotedPrintable(mail.text);
    const htmlPart = encodeQuotedPrintable(mail.html);
    const altParts = [
      `--${altBoundary}`,
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: quoted-printable",
      "",
      textPart,
      "",
      `--${altBoundary}`,
      "Content-Type: text/html; charset=UTF-8",
      "Content-Transfer-Encoding: quoted-printable",
      "",
      htmlPart,
      "",
      `--${altBoundary}--`,
      "",
    ];

    if (mail.attachments && mail.attachments.length > 0) {
      const relBoundary = `kcf-rel-${mail.id}`;
      const headers = [
        ...baseHeaders,
        `Content-Type: multipart/related; boundary="${relBoundary}"`,
      ];
      const attachmentParts = mail.attachments.flatMap((att) => {
        const b64 =
          att.content.toString("base64").match(/.{1,76}/g)?.join("\r\n") ?? "";
        return [
          `--${relBoundary}`,
          `Content-Type: ${att.contentType}; name="${att.filename}"`,
          "Content-Transfer-Encoding: base64",
          `Content-ID: <${att.cid}>`,
          `Content-Disposition: inline; filename="${att.filename}"`,
          "",
          b64,
          "",
        ];
      });
      const bodyParts = [
        `--${relBoundary}`,
        `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
        "",
        ...altParts,
        ...attachmentParts,
        `--${relBoundary}--`,
        "",
      ];
      return Buffer.from(
        `${headers.join("\r\n")}\r\n\r\n${bodyParts.join("\r\n")}`,
      ).toString("base64url");
    }

    const headers = [
      ...baseHeaders,
      `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    ];
    return Buffer.from(
      `${headers.join("\r\n")}\r\n\r\n${altParts.join("\r\n")}`,
    ).toString("base64url");
  }

  const textBody = encodeBase64Lines(mail.text);
  const headers = [
    ...baseHeaders,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
  ];
  return Buffer.from(
    `${headers.join("\r\n")}\r\n\r\n${textBody}\r\n`,
  ).toString("base64url");
}

function retryAfter(response: Response) {
  const value = response.headers.get("retry-after");
  if (!value) return 0;
  const seconds = /^\d+$/.test(value)
    ? Number(value)
    : (Date.parse(value) - Date.now()) / 1000;
  return Number.isFinite(seconds)
    ? Math.max(0, Math.min(86400, Math.ceil(seconds)))
    : 0;
}

export function createGmailSender(
  settings: GmailSettings,
  request: typeof fetch = fetch,
) {
  let cached: { token: string; expires: number } | undefined;
  let refreshing: Promise<string> | undefined;

  async function refresh(): Promise<string> {
    const response = await request("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: settings.GMAIL_CLIENT_ID,
        client_secret: settings.GMAIL_CLIENT_SECRET,
        refresh_token: settings.GMAIL_REFRESH_TOKEN,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const transient = response.status === 429 || response.status >= 500;
      throw new MailDeliveryError(
        transient
          ? "Gmail authorization temporarily unavailable"
          : "Gmail authorization failed; check credentials or reauthorize the sender",
        transient,
        retryAfter(response),
      );
    }
    const result = z
      .object({
        access_token: z.string().min(1),
        expires_in: z.number().positive(),
      })
      .safeParse(await response.json());
    if (!result.success)
      throw new MailDeliveryError(
        "Gmail authorization returned an invalid response",
      );
    cached = {
      token: result.data.access_token,
      expires: Date.now() + result.data.expires_in * 1000 - 60000,
    };
    return cached.token;
  }

  async function token() {
    if (cached && cached.expires > Date.now()) return cached.token;
    refreshing ??= refresh().finally(() => {
      refreshing = undefined;
    });
    return refreshing;
  }

  return async (mail: MailMessage): Promise<string> => {
    if (
      !settings.GMAIL_CLIENT_ID ||
      !settings.GMAIL_CLIENT_SECRET ||
      !settings.GMAIL_REFRESH_TOKEN ||
      !settings.GMAIL_SENDER_EMAIL
    )
      throw new MailDeliveryError(
        "Gmail is not configured; set the GMAIL_* environment variables",
      );
    const raw = encodeMessage(settings.GMAIL_SENDER_EMAIL, mail);
    try {
      // One retry only for a definitively rejected access token. Other failures
      // belong to the outbox, avoiding invisible SDK retries of messages.send.
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await request(
          "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${await token()}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ raw }),
            signal: AbortSignal.timeout(15000),
          },
        );
        if (response.status === 401 && attempt === 0) {
          cached = undefined;
          continue;
        }
        const result = await response.json().catch(() => null);
        if (!response.ok) {
          const reasons = result?.error?.errors;
          const limited =
            response.status === 429 ||
            (response.status === 403 &&
              Array.isArray(reasons) &&
              reasons.some((e: { reason?: string }) =>
                [
                  "rateLimitExceeded",
                  "userRateLimitExceeded",
                  "dailyLimitExceeded",
                ].includes(e.reason ?? ""),
              ));
          throw new MailDeliveryError(
            limited
              ? "Gmail sending limit reached; delivery will be retried"
              : response.status >= 500
                ? "Gmail temporarily unavailable"
                : "Gmail rejected the email; check sender permissions, API access and recipients",
            limited || response.status >= 500,
            retryAfter(response),
          );
        }
        if (typeof result?.id !== "string" || !result.id)
          throw new MailDeliveryError(
            "Gmail returned an invalid delivery response; acceptance is uncertain",
          );
        return result.id;
      }
      throw new MailDeliveryError("Gmail authorization failed", false);
    } catch (error) {
      if (error instanceof MailDeliveryError) throw error;
      throw new MailDeliveryError(
        "Gmail network request failed; delivery will be retried",
      );
    }
  };
}
