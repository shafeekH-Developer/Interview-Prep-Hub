import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { sendPasswordChangedEmail } from "../../../../lib/mail";
import { checkOtp } from "../../../../lib/otp";
import { hashPassword } from "../../../../lib/password";
import { validatePassword } from "../../../../lib/validatePassword";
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
    const passwordProblem = validatePassword(password, { email });
    if (passwordProblem) {
      return NextResponse.json({ error: passwordProblem }, { status: 400 });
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

    user.passwordHash = await hashPassword(password);
    user.emailVerified = true; // they proved they own this email
    user.failedLogins = 0; // a successful reset also lifts any login lock
    user.lockUntil = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1; // logs out every older session
    await user.save();

    // Tell the owner. A mail failure must not undo the password change.
    try {
      await sendPasswordChangedEmail(user.email, user.name);
    } catch (mailError) {
      console.error("Password-changed email failed", mailError);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}