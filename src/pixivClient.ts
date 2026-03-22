/**
 * Shared RPixiv instance for MCP tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { pixivConfig, logger, logError } from "./config.js";

let pixiv: RPixiv | undefined;

export async function initializePixiv(): Promise<RPixiv> {
  try {
    pixiv = new RPixiv(pixivConfig.proxyUrl);
    logger("Initializing Pixiv SDK");
    await pixiv.token();
    logger("Pixiv token obtained successfully");
    return pixiv;
  } catch (error) {
    logError("Failed to initialize Pixiv", error);
    throw new Error(
      `Failed to initialize Pixiv: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export function getPixiv(): RPixiv {
  if (!pixiv) {
    throw new Error("Pixiv client not initialized; call initializePixiv() first");
  }
  return pixiv;
}
