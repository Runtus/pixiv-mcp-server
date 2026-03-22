/**
 * Pixiv Image Tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { MCPToolResult } from "../types.js";
import { logger, logError } from "../config.js";

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

/** Axios may return Buffer (Node/Bun) or ArrayBuffer for responseType arraybuffer. */
function toArrayBuffer(
  data: unknown
): ArrayBuffer | null {
  if (!data) return null;
  if (data instanceof ArrayBuffer) return data;
  if (Buffer.isBuffer(data)) {
    const u = new Uint8Array(data.length);
    u.set(data);
    return u.buffer;
  }
  if (data instanceof Uint8Array) {
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  }
  return null;
}

function mimeFromUrl(imageUrl: string): string {
  if (imageUrl.endsWith(".gif")) return "image/gif";
  if (imageUrl.endsWith(".png")) return "image/png";
  return "image/jpeg";
}

export async function getImageStream(
  pixiv: RPixiv,
  imageUrl: string,
  maxBytes: number = DEFAULT_MAX_BYTES
): Promise<MCPToolResult> {
  try {
    logger("Fetching image stream", { imageUrl, maxBytes });

    if (!imageUrl || typeof imageUrl !== "string") {
      return {
        content: [{ type: "text", text: "Error: Invalid image URL provided" }],
        isError: true,
      };
    }

    const hostOk =
      imageUrl.includes("pixiv") || imageUrl.includes("pximg.net");
    if (!hostOk) {
      return {
        content: [
          {
            type: "text",
            text: "Error: URL must be a Pixiv CDN URL (pixiv.net or pximg.net)",
          },
        ],
        isError: true,
      };
    }

    const raw = await pixiv.getPixivStream(imageUrl, "arraybuffer");
    const imageData = toArrayBuffer(raw);

    if (!imageData || imageData.byteLength === 0) {
      return {
        content: [{ type: "text", text: "Error: Failed to retrieve image data" }],
        isError: true,
      };
    }

    if (imageData.byteLength > maxBytes) {
      return {
        content: [
          {
            type: "text",
            text:
              `Error: Image is ${imageData.byteLength} bytes, exceeds max_bytes (${maxBytes}). ` +
              `Try a smaller asset (e.g. _master1200 / regular) or increase max_bytes.`,
          },
        ],
        isError: true,
      };
    }

    const mimeType = mimeFromUrl(imageUrl);
    const base64 = Buffer.from(imageData).toString("base64");

    return {
      content: [
        {
          type: "image",
          data: base64,
          mimeType,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch image stream", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching image: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

export async function getImageInfo(imageUrl: string): Promise<MCPToolResult> {
  try {
    logger("Getting image info", { imageUrl });

    if (!imageUrl || typeof imageUrl !== "string") {
      return {
        content: [{ type: "text", text: "Error: Invalid image URL provided" }],
        isError: true,
      };
    }

    const urlObj = new URL(imageUrl);
    const filename = urlObj.pathname.split("/").pop() || "unknown";
    const fileext = filename.split(".").pop() || "unknown";

    const info = `
Image Information:
URL: ${imageUrl}
Filename: ${filename}
Format: ${fileext.toUpperCase()}
Host: ${urlObj.hostname}
    `.trim();

    return {
      content: [{ type: "text", text: info }],
    };
  } catch (error) {
    logError("Failed to get image info", error);
    return {
      content: [
        {
          type: "text",
          text: `Error getting image info: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
