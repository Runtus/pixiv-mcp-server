/**
 * Map internal tool results to MCP CallToolResult
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { MCPToolResult } from "../types.js";

export function toCallToolResult(r: MCPToolResult): CallToolResult {
  const content = r.content.map((c) => {
    if (c.type === "text") {
      return { type: "text" as const, text: c.text ?? "" };
    }
    if (c.type === "image") {
      if (c.data && c.mimeType) {
        return { type: "image" as const, data: c.data, mimeType: c.mimeType };
      }
      if (c.uri?.startsWith("data:")) {
        const m = /^data:([^;]+);base64,(.+)$/s.exec(c.uri);
        if (m) {
          return { type: "image" as const, data: m[2], mimeType: m[1] };
        }
      }
      return {
        type: "text" as const,
        text: "Error: invalid image result (missing data/mimeType)",
      };
    }
    return { type: "text" as const, text: String(c) };
  });

  return {
    content,
    isError: r.isError,
  };
}
