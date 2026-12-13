import { configuredApplicationOrigin } from "../app-origin";

export function shouldUseSecureCookies(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === "production") return true;
  if (env.YINSTATOP_LOCAL_ONLY === "1" && env.YINSTATOP_STAGING_MODE === "1") return false;
  try { return configuredApplicationOrigin(env)?.protocol === "https:"; }
  catch { return false; }
}
