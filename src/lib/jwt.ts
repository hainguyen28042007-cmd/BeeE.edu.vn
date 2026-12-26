import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "edu_assign_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET environment variable is required in production");
    }
    return new TextEncoder().encode("edu-assign-dev-only-secret-2026");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: "TEACHER" | "STUDENT";
  sessionVersion: number;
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
      const sv =
        typeof payload.sessionVersion === "number" ? payload.sessionVersion : 1;
      return { userId: payload.userId, role: payload.role, sessionVersion: sv };
    }
    return null;
  } catch {
    return null;
  }
}
