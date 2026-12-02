import { DIFFICULTIES, STATUSES } from "../models/Question";

type Result = { data: Record<string, unknown>; error?: string };

export function readQuestionBody(body: unknown, partial = false): Result {
  if (typeof body !== "object" || body === null) {
    return { data: {}, error: "Invalid request body" };
  }

  const b = body as Record<string, unknown>;
  const data: Record<string, unknown> = {};

  if (b.question !== undefined || !partial) {
    if (typeof b.question !== "string" || !b.question.trim()) {
      return { data, error: "Question is required" };
    }
    if (b.question.length > 500) {
      return { data, error: "Question is too long (max 500 characters)" };
    }
    data.question = b.question.trim();
  }

  if (b.answer !== undefined) {
    if (typeof b.answer !== "string" || b.answer.length > 5000) {
      return { data, error: "Answer must be text up to 5000 characters" };
    }
    data.answer = b.answer;
  }

  if (b.topic !== undefined || !partial) {
    if (typeof b.topic !== "string" || !b.topic.trim() || b.topic.length > 50) {
      return { data, error: "Topic is required (max 50 characters)" };
    }
    data.topic = b.topic.trim();
  }

  if (b.difficulty !== undefined) {
    if (!DIFFICULTIES.includes(b.difficulty as (typeof DIFFICULTIES)[number])) {
      return { data, error: "Difficulty must be Easy, Medium or Hard" };
    }
    data.difficulty = b.difficulty;
  }

  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status as (typeof STATUSES)[number])) {
      return { data, error: "Status must be New, Learning or Confident" };
    }
    data.status = b.status;
  }

  if (b.nextRevision !== undefined) {
    const date = new Date(String(b.nextRevision));
    if (Number.isNaN(date.getTime())) {
      return { data, error: "Revision date is not valid" };
    }
    data.nextRevision = date;
  }

  return { data };
}