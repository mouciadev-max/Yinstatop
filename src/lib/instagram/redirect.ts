import { applicationRedirect } from "../app-origin";

/** Build a callback redirect from the configured canonical origin. */
export function instagramSafeRedirect(requestUrl: string, destination: string): URL {
  return withClearedFragment(applicationRedirect(destination, requestUrl));
}

function withClearedFragment(url: URL): URL {
  // Meta can append #_=_ to the callback URL. An explicit empty fragment in
  // Location prevents browsers from carrying that fragment to the dashboard.
  url.href = `${url.href}#`;
  return url;
}
