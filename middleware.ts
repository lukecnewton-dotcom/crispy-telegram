import { NextRequest, NextResponse } from "next/server";

function unauthorized(): NextResponse {
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="BD Tracker"' },
  });
}

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  // Never gate cron endpoints — they use CRON_SECRET bearer instead.
  if (pathname.startsWith("/api/cron")) return NextResponse.next();

  // Only enforce basic-auth in production to avoid leaking creds via preview deploys.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return NextResponse.next();
  }

  const user = process.env.BASIC_AUTH_USER;
  const pass = process.env.BASIC_AUTH_PASS;
  if (!user || !pass) {
    // If creds not configured, don't block local dev.
    if (!process.env.VERCEL_ENV) return NextResponse.next();
    return unauthorized();
  }

  const header = req.headers.get("authorization");
  if (!header?.startsWith("Basic ")) return unauthorized();
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const idx = decoded.indexOf(":");
  if (idx < 0) return unauthorized();
  const providedUser = decoded.slice(0, idx);
  const providedPass = decoded.slice(idx + 1);
  if (providedUser !== user || providedPass !== pass) return unauthorized();

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
