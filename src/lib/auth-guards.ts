import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { getRoleDashboardPath, getSessionFromCookies } from "@/lib/auth";
import type { SessionPayload, UserRole } from "@/types";

/**
 * Ensures a Server Component page has an authenticated session (and optionally
 * matches one of the allowed roles). Redirects otherwise.
 */
export async function requirePageSession(
  allowedRoles?: UserRole[]
): Promise<SessionPayload> {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    redirect(getRoleDashboardPath(session.role));
  }

  return session;
}

/**
 * Ensures an API route handler has an authenticated session (and optionally
 * matches one of the allowed roles). Returns either { session } or { errorResponse }.
 */
export async function requireApiSession(
  allowedRoles?: UserRole[]
): Promise<
  | { session: SessionPayload; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { session };
}
