import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";

export async function GET() {
  try {
    const conn = await connectDB();
    return NextResponse.json({ ok: true, database: conn.connection.name });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 }
    );
  }
}