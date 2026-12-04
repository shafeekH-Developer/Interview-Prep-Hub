import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { issueOtp } from "../../../../lib/otp";
import { hashPassword } from "../../../../lib/password";
import { validatePassword } from "../../../../lib/validatePassword";
import { User } from "../../../../models/User";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || name.length > 60) {
      return NextResponse.json(
        { error: "Name is required (max 60 characters)" },
        { status: 400 }
      );
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
    }

    const passwordProblem = validatePassword(password, { email, name });
    if (passwordProblem) {
      return NextResponse.json({ error: passwordProblem }, { status: 400 });
    }

    await connectDB();

    const passwordHash = await hashPassword(password);
    const existing = await User.findOne({ email });

    if (existing && existing.emailVerified !== false) {
      return NextResponse.json(
        { error: "That email is already registered" },
        { status: 409 }
      );
    }

    if (existing) {
      // Started registering before but never verified: let them try again
      existing.name = name;
      existing.passwordHash = passwordHash;
      await existing.save();
    } else {
      await User.create({ name, email, passwordHash, emailVerified: false });
    }

    const sent = await issueOtp(email, "verify");
    if (!sent.ok) {
      return NextResponse.json(
        { error: sent.error, needsVerification: true, email },
        { status: sent.status }
      );
    }

    return NextResponse.json({ needsVerification: true, email }, { status: 201 });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "That email is already registered" },
        { status: 409 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}