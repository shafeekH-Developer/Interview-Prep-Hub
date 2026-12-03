import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { issueOtp } from "../../../../lib/otp";
import { User } from "../../../../models/User";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await connectDB();

    const user = await User.findOne({ email });
    if (user && user.emailVerified === false) {
      const sent = await issueOtp(email, "verify");
      if (!sent.ok) {
        return NextResponse.json({ error: sent.error }, { status: sent.status });
      }
    }

    // Same answer whether or not the account exists
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}