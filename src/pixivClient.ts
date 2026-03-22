/**
 * Shared RPixiv instance for MCP tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { pixivConfig, logger, logError } from "./config.js";

let pixiv: RPixiv | undefined;

/** runtu-pixiv-sdk passes this to axios `defaults.proxy` (expects host + port, not a URL string). */
function parseProxyUrl(
  raw?: string | null
): { host: string; port: number; protocol?: string } | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  try {
    const u = new URL(s);
    const protocol = u.protocol === "https:" ? "https" : "http";
    const host = u.hostname;
    const port = u.port
      ? parseInt(u.port, 10)
      : protocol === "https"
        ? 443
        : 80;
    if (!host || Number.isNaN(port)) return undefined;
    return { host, port, protocol };
  } catch {
    return undefined;
  }
}

/** Trim and strip accidental quotes so .env mistakes do not break OAuth. */
function normalizeRefreshTokenEnv(): void {
  const raw = process.env.REFRESH_TOKEN;
  if (typeof raw !== "string" || raw.length === 0) return;
  let t = raw.trim();
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    t = t.slice(1, -1).trim();
  }
  process.env.REFRESH_TOKEN = t;
}

function enrichPixivInitError(err: unknown): Error {
  const base = err instanceof Error ? err.message : String(err);
  if (!/invalid refresh token/i.test(base)) {
    return err instanceof Error ? err : new Error(base);
  }
  return new Error(
    `${base}\n\n` +
      "Troubleshooting: set a valid Pixiv REFRESH_TOKEN in .env (no extra quotes/spaces); " +
      "if you need a proxy, set PIXIV_PROXY_URL (e.g. http://127.0.0.1:7890); restart after changes."
  );
}

export async function initializePixiv(): Promise<RPixiv> {
  normalizeRefreshTokenEnv();
  const proxy = parseProxyUrl(pixivConfig.proxyUrl as string | undefined);
  if (pixivConfig.proxyUrl?.trim() && !proxy) {
    logger("PIXIV_PROXY_URL is set but could not be parsed as a URL; proxy disabled");
  }

  try {
    pixiv = new RPixiv(proxy);
    logger("Initializing Pixiv SDK");
    await pixiv.token();

    // With REFRESH_TOKEN from env, SDK defers OAuth until first API call — run one now so bad tokens fail at startup.
    if (
      process.env.REFRESH_TOKEN &&
      process.env.PIXIV_SKIP_STARTUP_AUTH_CHECK !== "true"
    ) {
      logger("Verifying Pixiv credentials (ranking probe)");
      await pixiv.getDayRanks("");
    }

    logger("Pixiv token obtained successfully");
    return pixiv;
  } catch (error) {
    logError("Failed to initialize Pixiv", error);
    throw enrichPixivInitError(error);
  }
}

export function getPixiv(): RPixiv {
  if (!pixiv) {
    throw new Error("Pixiv client not initialized; call initializePixiv() first");
  }
  return pixiv;
}
