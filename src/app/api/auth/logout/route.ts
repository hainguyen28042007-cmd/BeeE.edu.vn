import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL === "1" || req.headers.get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: 0,
  });
  return res;
}
