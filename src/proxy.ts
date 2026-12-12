import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const requestId =
    request.headers.get("x-request-id") ?? crypto.randomUUID();
  const startedAt = Date.now();
  const pathname = request.nextUrl.pathname;

  console.info(
    JSON.stringify({
      event: "api_request",
      requestId,
      method: request.method,
      path: pathname,
      timestamp: new Date(startedAt).toISOString(),
    }),
  );

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("x-request-id", requestId);
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
