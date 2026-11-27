import { schema } from "../../../db/index.js";

export const selectTaskColumns = {
  id: schema.tasks.id,
  title: schema.tasks.title,
  description: schema.tasks.description,
  deadline: schema.tasks.deadline,
  max_points: schema.tasks.maxPoints,
  auto_award_points: schema.tasks.autoAwardPoints,
  priority: schema.tasks.priority,
  created_by: schema.tasks.createdBy,
  archived_at: schema.tasks.archivedAt,
  created_at: schema.tasks.createdAt,
  updated_at: schema.tasks.updatedAt,
};

export const selectAssignmentColumns = {
  id: schema.taskAssignments.id,
  task_id: schema.taskAssignments.taskId,
  assignee_id: schema.taskAssignments.assigneeId,
  status: schema.taskAssignments.status,
  submission_note: schema.taskAssignments.submissionNote,
  submission_links: schema.taskAssignments.submissionLinks,
  first_submitted_at: schema.taskAssignments.firstSubmittedAt,
  submitted_at: schema.taskAssignments.submittedAt,
  is_late: schema.taskAssignments.isLate,
  late_delay_seconds: schema.taskAssignments.lateDelaySeconds,
  late_fallback: schema.taskAssignments.lateFallback,
  awarded_points: schema.taskAssignments.awardedPoints,
  evaluated_by: schema.taskAssignments.evaluatedBy,
  evaluated_at: schema.taskAssignments.evaluatedAt,
  evaluation_feedback: schema.taskAssignments.evaluationFeedback,
  created_at: schema.taskAssignments.createdAt,
  updated_at: schema.taskAssignments.updatedAt,
};

export const selectLedgerColumns = {
  id: schema.pointLedger.id,
  user_id: schema.pointLedger.userId,
  assignment_id: schema.pointLedger.assignmentId,
  points: schema.pointLedger.points,
  period_month: schema.pointLedger.periodMonth,
  source_type: schema.pointLedger.sourceType,
  actor_id: schema.pointLedger.actorId,
  note: schema.pointLedger.note,
  created_at: schema.pointLedger.createdAt,
};
