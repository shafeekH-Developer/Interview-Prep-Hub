import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import { getUserId } from "../../../../lib/auth";
import { User } from "../../../../models/User";

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId || !mongoose.isValidObjectId(userId)) {
      return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    }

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