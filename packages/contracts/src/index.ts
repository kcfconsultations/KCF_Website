import { z } from "zod";

export const text = z.string().trim().max(12000);
const short = z.string().trim().min(1).max(240);
export const httpsUrl = z
  .string()
  .url()
  .refine((v) => v.startsWith("https://"), "Use an HTTPS URL");
const asset = z
  .string()
  .refine(
    (v) =>
      v.startsWith("/media/") ||
      /^\/[a-zA-Z0-9._-]+$/.test(v) ||
      /^https:\/\//.test(v),
    "Use a media URL or local bundled asset",
  );
const strings = z.array(short).max(100);
const link = z.strictObject({ label: short, url: httpsUrl });
const socialLink = z.strictObject({ name: short, url: httpsUrl });
const footerContact = z.strictObject({
  label: short,
  text: short,
  url: z.union([
    httpsUrl,
    z.string().regex(/^\/[a-zA-Z0-9/_-]*$/, "Use a site path or HTTPS URL"),
    z.literal(""),
  ]),
});
const common = { needsReview: z.boolean().default(false) };
const copy = z.record(z.string().min(1).max(120), text);
const eventCta = z
  .strictObject({
    enabled: z.boolean(),
    label: short,
    url: z.union([httpsUrl, z.literal("")]),
  })
  .refine(
    (v) => !v.enabled || !!v.url,
    "Enabled event action requires an HTTPS link",
  );
export const contentSchemas = {
  "site-settings": z.strictObject({
    ...common,
    name: short,
    legalName: short,
    shortName: short,
    url: httpsUrl,
    email: z.string().email(),
    logoUrl: asset,
    socialImageUrl: asset,
    locale: short,
    language: short,
    socialImageWidth: z.number().int().positive(),
    socialImageHeight: z.number().int().positive(),
    socialLinks: z.array(socialLink).max(20),
    privacyUrl: z.union([httpsUrl, z.literal("")]),
    eventCta,
    footerDescription: text,
    footerTag: text,
    footerContacts: z.array(footerContact).max(20),
    introMessages: strings.min(1),
    introMetric: short,
    introTagline: short,
    copy,
  }),
  page: z
    .strictObject({
      ...common,
      id: z.enum(["home", "cases", "members", "connect"]),
      path: z.enum(["/", "/cases", "/members", "/connect"]),
      label: short,
      mainLabel: short,
      title: short,
      description: text,
      schemaType: z.enum(["WebPage", "CollectionPage", "ContactPage"]),
      enabled: z.boolean(),
      socialImageUrl: asset.optional(),
    })
    .refine(
      (v) =>
        ({
          home: "/",
          cases: "/cases",
          members: "/members",
          connect: "/connect",
        })[v.id] === v.path,
      "Route and page ID must match",
    ),
  home: z.strictObject({
    ...common,
    overline: short,
    title: text,
    description: text,
    meetLabel: short,
    badges: strings,
    pillarSubtitle: text,
    ctaOverline: short,
    ctaTitle: text,
    ctaDescription: text,
    ctaLabel: short,
    radarBadges: z
      .array(z.strictObject({ label: short, active: z.boolean() }))
      .max(3),
    copy,
  }),
  pillar: z.strictObject({
    ...common,
    id: short,
    title: short,
    desc: text,
    longDescription: text,
    icon: z.enum(["BookOpen", "Trophy", "Briefcase", "Lightbulb"]),
    tag: short,
    highlights: strings,
    timeline: short,
  }),
  "radar-hotspot": z.strictObject({
    ...common,
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    label: short,
    metric: short,
    tag: short,
    category: short,
  }),
  "marquee-item": z.strictObject({
    ...common,
    label: short,
    emphasis: z.boolean(),
  }),
  "case-page": z.strictObject({
    ...common,
    overline: short,
    title: text,
    description: text,
    copy,
  }),
  "case-study": z.strictObject({
    ...common,
    id: z.union([z.number().int(), short]),
    title: short,
    client: short,
    industry: short,
    metric: short,
    overview: text,
    tags: strings,
    impact: strings,
    cover: z.union([asset, z.literal("")]).optional(),
  }),
  "simulator-case": z.strictObject({
    ...common,
    id: short,
    client: short,
    industry: short,
    difficulty: short,
    problem: text,
    steps: z
      .array(
        z.strictObject({
          question: text.min(1),
          options: z
            .array(
              z.strictObject({
                text: text.min(1),
                correct: z.boolean(),
                feedback: text.min(1),
              }),
            )
            .min(2)
            .max(8)
            .refine(
              (v) => v.filter((o) => o.correct).length === 1,
              "Exactly one correct answer is required",
            ),
        }),
      )
      .min(1)
      .max(30),
  }),
  "member-page": z.strictObject({
    ...common,
    title: short,
    description: text,
    emptyMessage: text,
    copy,
  }),
  member: z.strictObject({
    ...common,
    name: short,
    role: short,
    memberType: z.enum(["leadership", "member", "alumni", "mentor"]),
    cohort: text,
    graduationYear: z.number().int().min(1950).max(2100).nullable(),
    biography: text,
    skills: strings,
    teamSlugs: strings,
    projectCredits: strings,
    placements: strings,
    photo: z.union([asset, z.literal("")]).optional(),
    links: z.array(link).max(10),
    featured: z.boolean(),
  }),
  team: z.strictObject({ ...common, name: short, description: text }),
  "connect-page": z.strictObject({
    ...common,
    title: short,
    description: text,
    audiences: strings.min(1),
    channels: z.array(link),
    confirmation: text,
    notificationRecipients: z.array(z.string().email()).min(1).max(10),
    copy,
  }),
  "ticker-config": z.strictObject({
    ...common,
    enabled: z.boolean(),
    disclosure: short,
    indianSymbols: z.array(z.string().regex(/^[A-Z0-9&.-]{1,20}$/)).max(25),
    usSymbols: z.array(z.string().regex(/^[A-Z0-9.-]{1,15}$/)).max(25),
  }),
} as const;
export type ContentType = keyof typeof contentSchemas;
export type ContentPayload<T extends ContentType> = z.output<
  (typeof contentSchemas)[T]
>;
export const contentTypes = Object.keys(contentSchemas) as [
  ContentType,
  ...ContentType[],
];
export function validateContent(type: ContentType, payload: unknown) {
  return contentSchemas[type].parse(payload);
}
export const entryInput = z.strictObject({
  type: z.enum(contentTypes),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/),
  order: z.number().int().min(0).max(10000),
  enabled: z.boolean(),
  payload: z.unknown(),
});
export const draftInput = entryInput
  .omit({ type: true, slug: true })
  .extend({ expectedVersion: z.number().int().min(1) });
export const publishInput = z.strictObject({
  expectedVersion: z.number().int().positive(),
  revisionId: z.string().uuid().optional(),
});
export const inquiryInput = z.strictObject({
  name: short,
  email: z.string().email().max(254),
  organization: text.max(200).default(""),
  audience: short,
  message: text.min(10).max(5000),
  consent: z.literal(true),
  source: z.enum(["connect"]),
  website: z.string().max(200).default(""),
  turnstileToken: z.string().max(2048),
  requestId: z.string().uuid(),
});
export const mediaInput = z.strictObject({
  name: short,
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
  bytes: z
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024),
  alt: text.max(500),
  caption: text.max(2000).default(""),
});
export const roleSchema = z.enum(["owner", "editor"]);
export type AdminRole = z.infer<typeof roleSchema>;
export type CreateEntryRequest = z.input<typeof entryInput>;
export type SaveDraftRequest = z.input<typeof draftInput>;
export type PublishRequest = z.input<typeof publishInput>;
export type InquiryRequest = z.input<typeof inquiryInput>;
export type MediaUploadRequest = z.input<typeof mediaInput>;
export type PublicContentPayload<T extends ContentType> =
  T extends "simulator-case"
    ? Omit<ContentPayload<T>, "needsReview" | "steps"> & {
        steps: { question: string; options: { text: string }[] }[];
      }
    : T extends "connect-page"
      ? Omit<ContentPayload<T>, "needsReview" | "notificationRecipients">
      : Omit<ContentPayload<T>, "needsReview">;
export type PublicContentEntry<T extends ContentType = ContentType> =
  T extends ContentType
    ? {
        id: string;
        type: T;
        slug: string;
        revision_id: string;
        version: number;
        order: number;
        enabled: boolean;
        payload: PublicContentPayload<T>;
      }
    : never;
export type PublicMediaEntry = {
  type: "media";
  slug: string;
  order: number;
  enabled: boolean;
  payload: { url: string; alt: string; caption: string };
};
export type PublicSiteResponse = {
  entries: (PublicContentEntry | PublicMediaEntry)[];
};
export type SimulatorEvaluation = {
  correct: boolean;
  feedback: string;
  correctOption: number;
  correctFeedback: string;
};
export function publicPayload(type: ContentType, payload: any) {
  const result = structuredClone(payload);
  delete result.needsReview;
  if (type === "connect-page") delete result.notificationRecipients;
  if (type === "simulator-case")
    result.steps = result.steps.map((s: any) => ({
      question: s.question,
      options: s.options.map((o: any) => ({ text: o.text })),
    }));
  return result;
}
export const singletonTypes = new Set<ContentType>([
  "site-settings",
  "home",
  "case-page",
  "member-page",
  "connect-page",
  "ticker-config",
]);
