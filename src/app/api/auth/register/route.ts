import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { setAuthCookie, signToken } from "../../../../lib/auth";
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
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
      return NextResponse.json(
        { error: "Password must be 8 to 72 characters" },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "That email is already registered" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    await setAuthCookie(signToken(String(user._id)));
    return NextResponse.json(
      { id: String(user._id), name: user.name, email: user.email },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}