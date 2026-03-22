/**
 * Pixiv keyword / ID search tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { MCPToolResult } from "../types.js";
import { logger, logError } from "../config.js";

function formatIllustLine(item: Record<string, unknown>, index: number): string {
  const id = item.id;
  const title = item.title ?? "Unknown";
  const name =
    (item.user as Record<string, unknown> | undefined)?.name ??
    (item as { userName?: string }).userName ??
    "Unknown";
  const bookmarks = (item as { total_bookmarks?: number }).total_bookmarks;
  const views = (item as { total_view?: number }).total_view;
  return `${index + 1}. [${String(title)}] by ${String(name)} (ID: ${String(id)}, views: ${views ?? "N/A"}, bookmarks: ${bookmarks ?? "N/A"})`;
}

export async function searchIllustsByKeywords(
  pixiv: RPixiv,
  keywords: string,
  limit: number
): Promise<MCPToolResult> {
  try {
    logger("searchIllusts", { keywords, limit });
    const res = await pixiv.searchIllusts(keywords);

    const axiosLike = res as { status?: number; data?: { illusts?: unknown[] }; err?: unknown };
    if (!axiosLike || axiosLike.status !== 200 || !axiosLike.data) {
      return {
        content: [
          {
            type: "text",
            text: `Search failed: ${axiosLike?.err != null ? String(axiosLike.err) : "no data"}`,
          },
        ],
        isError: true,
      };
    }

    const illusts = axiosLike.data.illusts ?? [];
    const slice = illusts.slice(0, Math.min(Math.max(limit, 1), 30));
    if (slice.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No illustrations found for keywords: ${keywords}`,
          },
        ],
      };
    }

    const lines = slice.map((item, i) => formatIllustLine(item as Record<string, unknown>, i));
    const next = axiosLike.data.next_url
      ? `\n\nnext_url: ${String(axiosLike.data.next_url)}`
      : "";

    return {
      content: [
        {
          type: "text",
          text: `Pixiv search ("${keywords}", top ${slice.length}):\n\n${lines.join("\n")}${next}`,
        },
      ],
    };
  } catch (error) {
    logError("searchIllusts", error);
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

export async function searchIllustById(pixiv: RPixiv, illustId: string): Promise<MCPToolResult> {
  try {
    logger("searchIllustsById", { illustId });
    const res = await pixiv.searchIllustsById(illustId);

    if (!res || res.status !== 200 || !res.data) {
      return {
        content: [
          {
            type: "text",
            text: `Lookup failed: ${res?.err != null ? String(res.err) : "no data"}`,
          },
        ],
        isError: true,
      };
    }

    const d = res.data;
    const text = [
      `Title: ${d.title}`,
      `ID: ${d.id}`,
      `Author: ${d.author.name} (${d.author.id})`,
      `Created: ${d.createDate}`,
      `Updated: ${d.updateDate}`,
      `Regular URL: ${d.image_urls.regular}`,
      `Original URL: ${d.image_urls.original}`,
      d.description ? `Description:\n${d.description}` : "",
      d.tags?.length ? `Tags: ${d.tags.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return {
      content: [{ type: "text", text }],
    };
  } catch (error) {
    logError("searchIllustsById", error);
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
