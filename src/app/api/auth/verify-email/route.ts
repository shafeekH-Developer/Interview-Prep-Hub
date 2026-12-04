import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { setAuthCookie, signToken } from "../../../../lib/auth";
import { checkOtp } from "../../../../lib/otp";
import { User } from "../../../../models/User";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and code are required" },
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

    const result = await checkOtp(email, "verify", code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    user.emailVerified = true;
    await user.save();

    await setAuthCookie(signToken(String(user._id), user.tokenVersion ?? 0));
    return NextResponse.json({
      id: String(user._id),
      name: user.name,
      email: user.email,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}