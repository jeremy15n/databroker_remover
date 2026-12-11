import { NextRequest, NextResponse } from "next/server";

// The app has no login: it is meant to be reached only from this computer.
// Rejecting unknown Host headers blocks DNS-rebinding attacks, where a website
// you visit points its own domain at 127.0.0.1 to drive this UI from your browser.
// Add extra names (e.g. a LAN hostname) with ALLOWED_HOSTS=name1,name2.
const ALLOWED = new Set(
  ["localhost", "127.0.0.1", "[::1]", ...(process.env.ALLOWED_HOSTS ?? "").split(",")]
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase().replace(/:\d+$/, "");
  if (!ALLOWED.has(host)) {
    return new NextResponse(
      `Host "${host}" is not allowed. Open the app at http://localhost, or add the name to ALLOWED_HOSTS.`,
      { status: 403 },
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/:path*",
};
