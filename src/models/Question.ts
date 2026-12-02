import { Schema, model, models } from "mongoose";

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export const STATUSES = ["New", "Learning", "Confident"] as const;

const questionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    question: { type: String, required: true, trim: true, maxlength: 500 },
    answer: { type: String, default: "", maxlength: 5000 },
    topic: { type: String, required: true, trim: true, maxlength: 50 },
    difficulty: { type: String, enum: DIFFICULTIES, default: "Medium" },
    status: { type: String, enum: STATUSES, default: "New" },
    nextRevision: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Question = models.Question || model("Question", questionSchema);