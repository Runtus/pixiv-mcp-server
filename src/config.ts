/**
 * Configuration for Pixiv MCP Server
 *
 * Environment variables (.env):
 * - Bun automatically loads a local `.env` when running with `bun`.
 * - Create a `.env` (ignored by git) to override values locally.
 * - See `.env.example` for available keys and sensible defaults.
 */

export interface PixivConfig {
  proxyUrl?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  requestDelay?: number; // 请求之间的延迟，避免被限流
}


// 从环境变量读取配置
export const pixivConfig: PixivConfig = {
  proxyUrl: process.env.PIXIV_PROXY_URL,
  timeout: parseInt(process.env.PIXIV_TIMEOUT || "30000"),
  retryAttempts: parseInt(process.env.PIXIV_RETRY_ATTEMPTS || "3"),
  retryDelay: parseInt(process.env.PIXIV_RETRY_DELAY || "1000"),
  requestDelay: parseInt(process.env.PIXIV_REQUEST_DELAY || "500"),
};

/**
 * 日志函数 - 仅输出到 stderr，不破坏 JSON-RPC 通信
 */
export function logger(message: string, data?: unknown) {
  const timestamp = new Date().toISOString();
  if (data) {
    console.error(`[${timestamp}] ${message}`, data);
  } else {
    console.error(`[${timestamp}] ${message}`);
  }
}

export function logError(message: string, error?: unknown) {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ERROR: ${message}`, error);
}
