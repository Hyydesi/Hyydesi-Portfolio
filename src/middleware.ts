import { NextResponse, type NextRequest } from "next/server";

/**
 * /dashboard sits behind a browser password prompt: any user name, and the
 * password in DASHBOARD_PASSWORD. Without one set it is open on this machine
 * and shut everywhere else.
 */
export function middleware(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) {
    return process.env.NODE_ENV === "development"
      ? NextResponse.next()
      : new NextResponse("Set DASHBOARD_PASSWORD to open the dashboard.", { status: 503 });
  }

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const given = atob(header.slice(6)).split(":").slice(1).join(":");
      if (given === password) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Password required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Dashboard", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/dashboard/:path*"] };
