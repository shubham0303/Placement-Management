import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ status: "logged_out" });
  clearSessionCookie(response);
  return response;
}
