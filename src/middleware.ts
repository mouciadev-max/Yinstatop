import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { isPublicStagingPath, isStagingAccessAuthorized } from "@/lib/staging-access";
import { dashboardForRole, roleSafeDashboardRedirect } from "@/lib/auth/authorization";
import { applicationRedirect } from "@/lib/app-origin";

const SESSION_COOKIE_NAME = "yinstatop_session";

function getAuthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is missing.");
  }
  return new TextEncoder().encode(secret);
}

async function getSessionUser(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const secretKey = getAuthSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    return payload as {
      userId: string;
      email: string;
      role: string;
    };
  } catch {
    return null;
  }
}

const DASHBOARD_ROUTES = ["/dashboard/creator", "/dashboard/brand"];
const AUTH_ROUTES = ["/login", "/signup"];
export async function middleware(request: NextRequest) {
  if (process.env.YINSTATOP_STAGING_MODE === "1" && !isPublicStagingPath(request.nextUrl.pathname)) {
    const authorized = isStagingAccessAuthorized(
      request.headers.get("authorization"),
      process.env.STAGING_ACCESS_USERNAME,
      process.env.STAGING_ACCESS_PASSWORD,
    );
    if (!authorized) {
      return new NextResponse("Staging access required.", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Yinstatop Staging", charset="UTF-8"',
          "Cache-Control": "no-store",
        },
      });
    }
  }

  const user = await getSessionUser(request);
  const { pathname } = request.nextUrl;

  const isAuthRoute = AUTH_ROUTES.includes(pathname);
  const isDashboardRoute = DASHBOARD_ROUTES.some((route) =>
    pathname === route || pathname.startsWith(route + "/")
  );

  // Redirect authenticated users away from auth pages
  if (user && isAuthRoute) {
    const dashboard = dashboardForRole(user.role);
    return NextResponse.redirect(applicationRedirect(dashboard, request.url));
  }

  if (user) {
    const safeDashboard = roleSafeDashboardRedirect(pathname, user.role);
    if (safeDashboard) return NextResponse.redirect(applicationRedirect(safeDashboard, request.url));
  }

  // Redirect unauthenticated users away from dashboard routes
  if (!user && isDashboardRoute) {
    return NextResponse.redirect(
      applicationRedirect(`/login?callbackUrl=${encodeURIComponent(pathname)}`, request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};
