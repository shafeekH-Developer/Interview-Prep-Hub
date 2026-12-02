import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { getUserId } from "../../../../lib/auth";
import { readQuestionBody } from "../../../../lib/validateQuestion";
import { Question } from "../../../../models/Question";

type Context = { params: Promise<{ id: string }> };

const DAY_MS = 24 * 60 * 60 * 1000;

// When the status changes, decide when the question should come back
function nextRevisionFor(status: unknown): Date | null {
  const now = Date.now();
  if (status === "Learning") return new Date(now + 1 * DAY_MS);
  if (status === "Confident") return new Date(now + 7 * DAY_MS);
  if (status === "New") return new Date(now);
  return null;
}

export async function PUT(request: Request, context: Context) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const { data, error } = readQuestionBody(body, true);
    if (error || !data) {
      return NextResponse.json(
        { error: error ?? "Invalid question" },
        { status: 400 }
      );
    }

    const update: Record<string, unknown> = { ...data };
    const revision = nextRevisionFor(update.status);
    if (revision) update.nextRevision = revision;

    await connectDB();
    const question = await Question.findOneAndUpdate(
      { _id: id, userId },
      update,
      { new: true, runValidators: true }
    );

    if (!question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    return NextResponse.json(question);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    await connectDB();
    const question = await Question.findOneAndDelete({ _id: id, userId });

    if (!question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}