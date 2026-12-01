/**
 * Maintenance mode entry points, used by src/server.ts.
 *
 * MAINTENANCE_MODE is read at request time on the server. It deliberately has
 * no VITE_ prefix, so it is never compiled into the browser bundle.
 */
import { maintenanceConfig } from "./config";
import { renderMaintenancePage, resolveConfig } from "./render";

export function isMaintenanceMode(): boolean {
  const v = process.env.MAINTENANCE_MODE?.trim().toLowerCase();
  return v === "true" || v === "1" || v === "on";
}

/**
 * Always answers 503 (Service Unavailable) with Retry-After and no caching.
 * That is the signal search engines read as "temporary, keep the old pages".
 */
export function maintenanceResponse(request: Request): Response {
  const retry = String(maintenanceConfig.retryAfterSeconds);
  const headers: Record<string, string> = {
    "cache-control": "no-store",
    "retry-after": retry,
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
  };

  try {
    const cfg = resolveConfig();
    if (cfg.noindex) headers["x-robots-tag"] = "noindex";

    // Page views get the branded page. API/server-function calls get plain text.
    const isPageView = request.method === "GET" || request.method === "HEAD";
    if (!isPageView) {
      return new Response("Service temporarily unavailable.", {
        status: 503,
        headers: { ...headers, "content-type": "text/plain; charset=utf-8" },
      });
    }

    const body = request.method === "HEAD" ? null : renderMaintenancePage(cfg);
    return new Response(body, {
      status: 503,
      headers: { ...headers, "content-type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    // Never expose internals; fall back to the simplest possible 503.
    console.error("Maintenance page failed to render:", error);
    return new Response("Service temporarily unavailable.", {
      status: 503,
      headers: { ...headers, "content-type": "text/plain; charset=utf-8" },
    });
  }
}
