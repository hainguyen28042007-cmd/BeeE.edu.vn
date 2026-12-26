import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "edu_assign_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "edu-assign-dev-secret-2026";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: "TEACHER" | "STUDENT";
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      (payload.role === "TEACHER" || payload.role === "STUDENT")
    ) {
      return { userId: payload.userId, role: payload.role };
    }
    return null;
  } catch {
    return null;
  }
}
