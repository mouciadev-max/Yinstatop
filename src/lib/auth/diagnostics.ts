function safeToken(value: unknown, fallback: string): string {
  return typeof value === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(value) ? value : fallback;
}

/** Logs only operation and error identifiers, never request data or exception messages. */
export function logAuthActionFailure(operation: string, phase: string, error: unknown): void {
  const details = error && typeof error === "object" ? error as { name?: unknown; code?: unknown } : {};
  const record = {
    operation: safeToken(operation, "auth"),
    phase: safeToken(phase, "unknown"),
    errorName: safeToken(details.name, "Error"),
    ...(typeof details.code === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(details.code) ? { errorCode: details.code } : {}),
  };
  console.error(`[auth] ${JSON.stringify(record)}`);
}
