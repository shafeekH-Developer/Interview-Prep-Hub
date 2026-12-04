import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { setAuthCookie, signToken } from "../../../../lib/auth";
import {
  isLocked,
  lockMessage,
  newLockUntil,
  shouldLock,
} from "../../../../lib/lockout";
import {
  burnPasswordCheck,
  hashPassword,
  isLegacyHash,
  verifyPassword,
} from "../../../../lib/password";
import { User } from "../../../../models/User";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email });

    // Locked accounts are refused even if the password is correct
    if (user && isLocked(user.lockUntil)) {
      return NextResponse.json(
        { error: lockMessage(user.lockUntil) },
        { status: 429 }
      );
    }

    if (!user) {
      // Spend similar time as a real check so unknown emails can't be spotted
      await burnPasswordCheck(password);
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const matches = await verifyPassword(password, user.passwordHash);

    if (!matches) {
      // Count the failure atomically, so parallel attempts can't skip the counter
      const updated = await User.findOneAndUpdate(
        { _id: user._id },
        { $inc: { failedLogins: 1 } },
        { new: true }
      );

      if (updated && shouldLock(updated.failedLogins)) {
        const until = newLockUntil();
        await User.updateOne(
          { _id: user._id },
          { $set: { failedLogins: 0, lockUntil: until } }
        );
        return NextResponse.json(
          { error: lockMessage(until) },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Correct password: clear any failed-attempt history
    if (user.failedLogins > 0 || user.lockUntil) {
      await User.updateOne(
        { _id: user._id },
        { $set: { failedLogins: 0 }, $unset: { lockUntil: 1 } }
      );
    }

    // Upgrade an old bcrypt hash to Argon2id now that we have the real password.
    // If this fails, the login still works and it is tried again next time.
    if (isLegacyHash(user.passwordHash)) {
      try {
        await User.updateOne(
          { _id: user._id },
          { $set: { passwordHash: await hashPassword(password) } }
        );
      } catch (upgradeError) {
        console.error("Password hash upgrade failed", upgradeError);
      }
    }

    // The password is right but the email was never verified
    if (user.emailVerified === false) {
      return NextResponse.json(
        { needsVerification: true, email: user.email },
        { status: 403 }
      );
    }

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