import { getSafeCallbackUrl } from "../auth/validation";

export function safeCreatorOnboardingDestination(value: string | null): string {
  return getSafeCallbackUrl(value, "CREATOR");
}
