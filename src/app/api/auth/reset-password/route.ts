import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { checkOtp } from "../../../../lib/otp";
import { User } from "../../../../models/User";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and code are required" },
        { status: 400 }
      );
    }

    // Check the password first, so a weak password doesn't use up a code attempt
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
      return NextResponse.json(
        { error: "Password must be 8 to 72 characters" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { error: "Code is wrong or has expired" },
        { status: 400 }
      );
    }

    const result = await checkOtp(email, "reset", code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.emailVerified = true; // they proved they own this email
    await user.save();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}