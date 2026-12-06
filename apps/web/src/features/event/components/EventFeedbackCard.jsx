import React, { useId, useState } from "react";
import { AlertCircle, Check, Star } from "lucide-react";
import {
  containsDisallowedMarkup,
  EVENT_FIELD_LIMITS,
  sanitizeEventText,
} from "@kcf/contracts";
import { submitApplicantFeedback } from "../services/recruitment-client.js";

const STAR_LABELS = [
  "1 star - Poor",
  "2 stars - Fair",
  "3 stars - Good",
  "4 stars - Very good",
  "5 stars - Excellent",
];

export default function EventFeedbackCard({ initialFeedback = null }) {
  const commentId = useId();
  const [saved, setSaved] = useState(initialFeedback);
  const [editing, setEditing] = useState(!initialFeedback);
  const [rating, setRating] = useState(initialFeedback?.rating || 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(initialFeedback?.comment || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const displayedRating = hoverRating || rating;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError("Please select a star rating from 1 to 5.");
      return;
    }

    const cleanedComment = sanitizeEventText(comment);
    if (cleanedComment.length > EVENT_FIELD_LIMITS.feedbackCommentMax) {
      setError(
        `Comment must be at most ${EVENT_FIELD_LIMITS.feedbackCommentMax} characters.`,
      );
      return;
    }
    if (cleanedComment && containsDisallowedMarkup(cleanedComment)) {
      setError("Comment must be plain text without HTML tags or unsafe links.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitApplicantFeedback({
        rating,
        comment: cleanedComment,
      });
      setSaved(result);
      setComment(result.comment || "");
      setEditing(false);
    } catch (err) {
      setError(err?.message || "Could not submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      data-part="event-feedback-card"
      className="rounded-xl border border-white/[0.08] bg-[#0D0D0D] p-4"
    >
      {saved && !editing ? (
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F0EDE5]">
              <Check className="h-3.5 w-3.5 text-[#ED2338]" aria-hidden="true" />
              <span>Thanks for rating your experience</span>
            </p>
            <div
              className="flex items-center gap-1"
              aria-label={`Rated ${saved.rating} out of 5 stars`}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-4 w-4 ${
                    n <= saved.rating
                      ? "fill-[#ED2338] text-[#ED2338]"
                      : "text-[#404040]"
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            {saved.comment ? (
              <p className="text-xs leading-relaxed text-[#A3A3A3]">
                {saved.comment}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              setRating(saved.rating);
              setComment(saved.comment || "");
              setError("");
              setEditing(true);
            }}
            className="shrink-0 cursor-pointer text-xs font-medium text-[#A3A3A3] underline underline-offset-4 transition-colors hover:text-[#F0EDE5]"
          >
            Edit
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#F0EDE5]">
              How was your experience on the site?
            </p>

            <div
              role="radiogroup"
              tabIndex={-1}
              aria-label="Website experience rating"
              className="flex items-center gap-1"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= displayedRating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={STAR_LABELS[star - 1]}
                    onMouseEnter={() => setHoverRating(star)}
                    onClick={() => {
                      setRating(star);
                      setError("");
                    }}
                    className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ED2338]"
                  >
                    <Star
                      className={`h-5 w-5 transition-colors ${
                        active
                          ? "fill-[#ED2338] text-[#ED2338]"
                          : "text-[#525252] hover:text-[#A3A3A3]"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor={commentId} className="sr-only">
              Optional comment about the website experience
            </label>
            <textarea
              id={commentId}
              rows={2}
              maxLength={EVENT_FIELD_LIMITS.feedbackCommentMax}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError("");
              }}
              placeholder="Optional: share what worked well or what felt rough"
              className="ev-field-input resize-none text-xs"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] text-[#777777]">
              <span className="ev-mono tabular-nums">
                {comment.length}/{EVENT_FIELD_LIMITS.feedbackCommentMax}
              </span>
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-xs text-[#f87171]"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            {saved ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
                className="ev-btn-glass cursor-pointer rounded-md px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              disabled={submitting || rating === 0}
              data-part="event-feedback-submit"
              className="ev-btn-primary cursor-pointer rounded-md px-4 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Sending..." : "Submit feedback"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
