import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";
import { getUserId } from "../../../lib/auth";
import { readQuestionBody } from "../../../lib/validateQuestion";
import { Question } from "../../../models/Question";

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    await connectDB();

    const topic = new URL(request.url).searchParams.get("topic");
    const filter: Record<string, unknown> = { userId };
    if (topic) filter.topic = topic;

    const questions = await Question.find(filter).sort({ _id: -1 });
    return NextResponse.json(questions);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Please log in" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const { data, error } = readQuestionBody(body, false);
    if (error || !data) {
      return NextResponse.json(
        { error: error ?? "Invalid question" },
        { status: 400 }
      );
    }

    await connectDB();
    const question = await Question.create({ ...data, userId });
    return NextResponse.json(question, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}