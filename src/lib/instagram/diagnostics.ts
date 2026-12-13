type DiagnosticError = {
  name?: unknown;
  code?: unknown;
  category?: unknown;
  metaCode?: unknown;
  metaSubcode?: unknown;
  metaType?: unknown;
};

function safeString(value: unknown, fallback: string): string {
  return typeof value === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(value) ? value : fallback;
}

function safeNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isSafeInteger(value) ? value : undefined;
}

/** Emits only allowlisted diagnostic fields; never logs error messages, URLs, tokens, or state. */
export function logInstagramOAuthFailure(event: string, phase: string, error?: unknown): void {
  const details = error && typeof error === "object" ? error as DiagnosticError : {};
  const record = {
    event: safeString(event, "oauth_failure"),
    phase: safeString(phase, "unknown"),
    errorName: safeString(details.name, error ? "Error" : "None"),
    errorCode: safeString(details.code, ""),
    category: safeString(details.category, ""),
    metaCode: safeNumber(details.metaCode),
    metaSubcode: safeNumber(details.metaSubcode),
    metaType: safeString(details.metaType, ""),
  };
  console.error(`[instagram-oauth] ${JSON.stringify(Object.fromEntries(Object.entries(record).filter(([, value]) => value !== "" && value !== undefined)))}`);
}
