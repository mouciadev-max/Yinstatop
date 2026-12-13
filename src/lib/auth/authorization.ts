export function dashboardForRole(role: string): string {
  return role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator";
}

export function roleSafeDashboardRedirect(pathname: string, role: string): string | null {
  const creatorPath = pathname === "/dashboard/creator" || pathname.startsWith("/dashboard/creator/");
  const brandPath = pathname === "/dashboard/brand" || pathname.startsWith("/dashboard/brand/");
  if (creatorPath && role !== "CREATOR") return dashboardForRole(role);
  if (brandPath && role !== "BRAND") return dashboardForRole(role);
  return null;
}
