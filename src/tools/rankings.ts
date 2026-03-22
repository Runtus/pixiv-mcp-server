/**
 * Pixiv Ranking Tools
 *
 * Date handling matches runtu-pixiv-sdk `getRanks`: API query `date` is `YYYY-MM-DD`.
 * When `range` is omitted or empty, SDK uses `moment().subtract(1, 'days').format('YYYY-MM-DD')`
 * (previous calendar day in local time).
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { MCPToolResult } from "../types.js";
import { logger, logError } from "../config.js";
import * as imagesTools from "./images.js";

/** Normalize MCP input: undefined / null / whitespace / "" → treat as omitted for SDK. */
function normalizeRankDateParam(date: string | undefined | null): string | undefined {
  if (date == null) return undefined;
  const t = String(date).trim();
  return t === "" ? undefined : t;
}

/** Same default as SDK when range is omitted: yesterday (local), YYYY-MM-DD. */
function defaultRankDateYyyyMmDd(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function getDailyRanks(
  pixiv: RPixiv,
  date?: string
): Promise<MCPToolResult> {
  try {
    const range = normalizeRankDateParam(date);
    const effectiveDateLabel = range ?? defaultRankDateYyyyMmDd();

    logger("Fetching daily rankings", { date, range, effectiveDateLabel });

    // SDK: falsy range → previous day YYYY-MM-DD; non-empty → moment(range).format('YYYY-MM-DD')
    const rankings = await pixiv.getDayRanks((range ?? "") as string);

    const payload =
      rankings && typeof rankings === "object" && "data" in rankings
        ? (rankings as { data?: { illusts?: unknown[] } }).data
        : rankings;
    const illusts = (payload as { illusts?: unknown[] } | undefined)?.illusts;

    if (!illusts || !Array.isArray(illusts)) {
      return {
        content: [
          {
            type: "text",
            text: "Error: Invalid response format from Pixiv API",
          },
        ],
        isError: true,
      };
    }

    const items = illusts.slice(0, 10);
    const formattedResults = items
      .map(
        (item: any, index: number) =>
          `${index + 1}. [${item.title || "Unknown"}] by ${item.userName || "Unknown"} ` +
          `(ID: ${item.id}, Views: ${item.viewCount || "N/A"}, Bookmarks: ${item.bookmarkCount || "N/A"})`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text:
            `Daily Pixiv Top 10 Illustrations (ranking date: ${effectiveDateLabel}):\n\n` +
            formattedResults,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch daily rankings", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching daily rankings: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

/** App API illust shape (snake_case). */
type RankIllust = {
  id?: number;
  title?: string;
  image_urls?: { medium?: string; large?: string; square_medium?: string };
  page_count?: number;
  meta_pages?: Array<{ image_urls?: { medium?: string; large?: string } }>;
};

function pickRankIllustImageUrl(item: RankIllust): string | undefined {
  const u =
    item.image_urls?.medium ||
    item.image_urls?.large ||
    item.image_urls?.square_medium;
  if (u) return u;
  const first = item.meta_pages?.[0];
  return first?.image_urls?.medium || first?.image_urls?.large;
}

/**
 * Fetch daily ranking and return the cover image for rank N (1–10) via CDN URL from the API payload.
 */
export async function getDailyRankImage(
  pixiv: RPixiv,
  date: string | undefined,
  rank: number,
  maxBytes?: number
): Promise<MCPToolResult> {
  const range = normalizeRankDateParam(date);
  const effectiveDateLabel = range ?? defaultRankDateYyyyMmDd();
  const position = Math.min(Math.max(rank, 1), 10);

  try {
    logger("Fetching daily rank image", { date, range, effectiveDateLabel, rank: position });
    const rankings = await pixiv.getDayRanks((range ?? "") as string);

    const payload =
      rankings && typeof rankings === "object" && "data" in rankings
        ? (rankings as { data?: { illusts?: unknown[] } }).data
        : rankings;
    const illusts = (payload as { illusts?: unknown[] } | undefined)?.illusts;

    if (!illusts || !Array.isArray(illusts) || illusts.length < position) {
      return {
        content: [
          {
            type: "text",
            text:
              "Error: Daily ranking has no data for that rank, or invalid API response.",
          },
        ],
        isError: true,
      };
    }

    const item = illusts[position - 1] as RankIllust;
    const imageUrl = pickRankIllustImageUrl(item);
    if (!imageUrl) {
      return {
        content: [
          {
            type: "text",
            text: `Error: No image URL in ranking payload for rank ${position} (id: ${item.id ?? "?"})`,
          },
        ],
        isError: true,
      };
    }

    const caption = `${item.title ?? "Untitled"} (#${position}, ${effectiveDateLabel}, illust ${item.id})`;
    const img = await imagesTools.getImageStream(pixiv, imageUrl, maxBytes);
    if (img.isError) return img;

    const textLine = { type: "text" as const, text: caption };
    return {
      content: [textLine, ...(img.content ?? [])],
    };
  } catch (error) {
    logError("Failed to fetch daily rank image", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching daily rank image: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

export async function getWeeklyRanks(
  pixiv: RPixiv,
  date?: string
): Promise<MCPToolResult> {
  try {
    const range = normalizeRankDateParam(date);
    const effectiveDateLabel = range ?? defaultRankDateYyyyMmDd();

    logger("Fetching weekly rankings", { date, range, effectiveDateLabel });
    const rankings = await pixiv.getWeekRanks((range ?? "") as string);

    const payload =
      rankings && typeof rankings === "object" && "data" in rankings
        ? (rankings as { data?: { illusts?: unknown[] } }).data
        : rankings;
    const illusts = (payload as { illusts?: unknown[] } | undefined)?.illusts;

    if (!illusts || !Array.isArray(illusts)) {
      return {
        content: [
          {
            type: "text",
            text: "Error: Invalid response format from Pixiv API",
          },
        ],
        isError: true,
      };
    }

    const items = illusts.slice(0, 10);
    const formattedResults = items
      .map(
        (item: any, index: number) =>
          `${index + 1}. [${item.title || "Unknown"}] by ${item.userName || "Unknown"} ` +
          `(ID: ${item.id}, Views: ${item.viewCount || "N/A"}, Bookmarks: ${item.bookmarkCount || "N/A"})`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text:
            `Weekly Pixiv Top 10 Illustrations (reference date: ${effectiveDateLabel}):\n\n` +
            formattedResults,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch weekly rankings", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching weekly rankings: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

export async function getMonthlyRanks(
  pixiv: RPixiv,
  date?: string
): Promise<MCPToolResult> {
  try {
    const range = normalizeRankDateParam(date);
    const effectiveDateLabel = range ?? defaultRankDateYyyyMmDd();

    logger("Fetching monthly rankings", { date, range, effectiveDateLabel });
    const rankings = await pixiv.getMonthRanks((range ?? "") as string);

    const payload =
      rankings && typeof rankings === "object" && "data" in rankings
        ? (rankings as { data?: { illusts?: unknown[] } }).data
        : rankings;
    const illusts = (payload as { illusts?: unknown[] } | undefined)?.illusts;

    if (!illusts || !Array.isArray(illusts)) {
      return {
        content: [
          {
            type: "text",
            text: "Error: Invalid response format from Pixiv API",
          },
        ],
        isError: true,
      };
    }

    const items = illusts.slice(0, 10);
    const formattedResults = items
      .map(
        (item: any, index: number) =>
          `${index + 1}. [${item.title || "Unknown"}] by ${item.userName || "Unknown"} ` +
          `(ID: ${item.id}, Views: ${item.viewCount || "N/A"}, Bookmarks: ${item.bookmarkCount || "N/A"})`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text:
            `Monthly Pixiv Top 10 Illustrations (reference date: ${effectiveDateLabel}):\n\n` +
            formattedResults,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch monthly rankings", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching monthly rankings: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
