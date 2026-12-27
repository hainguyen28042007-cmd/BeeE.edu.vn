import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/student") ||
    pathname.startsWith("/settings")
  ) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const session = await verifySessionToken(token);
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (pathname.startsWith("/teacher") && session.role !== "TEACHER") {
      return NextResponse.redirect(new URL("/student", request.url));
    }

    // Allow TEACHER to preview student exam workspace & attempt review pages
    const isTeacherPreviewRoute =
      session.role === "TEACHER" &&
      ( /^\/student\/tests\/[^/]+\/take/.test(pathname) ||
        /^\/student\/attempts\/[^/]+/.test(pathname) );

    if (
      pathname.startsWith("/student") &&
      session.role !== "STUDENT" &&
      !isTeacherPreviewRoute
    ) {
      return NextResponse.redirect(new URL("/teacher", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/teacher/:path*", "/student/:path*", "/settings/:path*"],
};
