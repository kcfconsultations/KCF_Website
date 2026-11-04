import { z } from "zod";
import { httpsUrl, short } from "./primitives.ts";

export const IST_TIME_ZONE = "Asia/Kolkata";
export const periodMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM month format");

export const isoTimestampSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/,
    "Use an ISO-8601 timestamp with timezone",
  )
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid calendar timestamp");

const istMonthFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});

export function getIstPeriodMonth(
  input: Date | string | number = new Date(),
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime()))
    throw new Error("Invalid timestamp for IST period calculation");
  const parts = istMonthFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  if (!year || !month) throw new Error("Unable to format IST period month");
  return `${year}-${month}`;
}

export function getIstMonthBounds(periodMonth: string) {
  const valid = periodMonthSchema.parse(periodMonth);
  const [yearPart, monthPart] = valid.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  const nextMonth =
    month === 12
      ? `${year + 1}-01`
      : `${year}-${String(month + 1).padStart(2, "0")}`;
  const previousMonth =
    month === 1
      ? `${year - 1}-12`
      : `${year}-${String(month - 1).padStart(2, "0")}`;
  return {
    periodMonth: valid,
    startUtc: new Date(`${valid}-01T00:00:00.000+05:30`),
    endUtc: new Date(`${nextMonth}-01T00:00:00.000+05:30`),
    previousMonth,
  };
}

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export const assignmentStatusSchema = z.enum([
  "assigned",
  "pending_evaluation",
  "revision_requested",
  "completed",
  "cancelled",
]);
export const submissionLinkSchema = z.strictObject({
  label: short,
  url: httpsUrl,
});

export const createTaskInput = z
  .strictObject({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(10000),
    deadline: isoTimestampSchema,
    maxPoints: z.number().int().min(1).max(10000),
    autoAwardPoints: z.boolean().default(false),
    priority: taskPrioritySchema.default("medium"),
    assignToAll: z.boolean().default(false),
    assigneeIds: z
      .array(z.string().trim().min(1).max(128))
      .max(500)
      .default([]),
    notifyByEmail: z.boolean().default(true),
  })
  .refine(
    (v) => v.assignToAll || v.assigneeIds.length > 0,
    "Select at least one assignee or assign to all active members",
  );

export const updateTaskInput = z.strictObject({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).max(10000).optional(),
  deadline: isoTimestampSchema.optional(),
  maxPoints: z.number().int().min(1).max(10000).optional(),
  autoAwardPoints: z.boolean().optional(),
  priority: taskPrioritySchema.optional(),
  addAssigneeIds: z
    .array(z.string().trim().min(1).max(128))
    .max(500)
    .optional(),
  archived: z.boolean().optional(),
  cancelPending: z.boolean().optional(),
});

export const submitTaskInput = z.strictObject({
  note: z.string().trim().max(4000).default(""),
  links: z.array(submissionLinkSchema).max(5).default([]),
});

export const evaluateTaskInput = z.discriminatedUnion("decision", [
  z.strictObject({
    decision: z.literal("approve"),
    awardedPoints: z.number().int().min(0).max(10000),
    feedback: z.string().trim().max(4000).default(""),
  }),
  z.strictObject({
    decision: z.literal("request_revision"),
    feedback: z
      .string()
      .trim()
      .min(1, "Provide revision instructions for the member")
      .max(4000),
  }),
]);

export const manualPointAdjustmentInput = z.strictObject({
  userId: z.string().trim().min(1).max(128),
  points: z
    .number()
    .int()
    .min(-10000)
    .max(10000)
    .refine((v) => v !== 0, "Adjustment must be non-zero"),
  periodMonth: periodMonthSchema,
  note: z.string().trim().min(3).max(1000),
});

export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type AssignmentStatus = z.infer<typeof assignmentStatusSchema>;
export type CreateTaskRequest = z.input<typeof createTaskInput>;
export type UpdateTaskRequest = z.input<typeof updateTaskInput>;
export type SubmitTaskRequest = z.input<typeof submitTaskInput>;
export type EvaluateTaskRequest = z.input<typeof evaluateTaskInput>;
export type ManualPointAdjustmentRequest = z.input<
  typeof manualPointAdjustmentInput
>;
