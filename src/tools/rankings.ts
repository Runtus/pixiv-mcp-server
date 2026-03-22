/**
 * Pixiv Ranking Tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { MCPToolResult } from "../types.js";
import { logger, logError } from "../config.js";

export async function getDailyRanks(
  pixiv: RPixiv,
  date?: string
): Promise<MCPToolResult> {
  try {
    logger("Fetching daily rankings", { date });
    const rankings = await pixiv.getDayRanks(date);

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
            `Daily Pixiv Top 10 Illustrations${date ? ` (${date})` : ""}:\n\n` +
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

export async function getWeeklyRanks(
  pixiv: RPixiv,
  date?: string
): Promise<MCPToolResult> {
  try {
    logger("Fetching weekly rankings", { date });
    const rankings = await pixiv.getWeekRanks(date);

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
            `Weekly Pixiv Top 10 Illustrations${date ? ` (Week of ${date})` : ""}:\n\n` +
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
    logger("Fetching monthly rankings", { date });
    const rankings = await pixiv.getMonthRanks(date);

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
            `Monthly Pixiv Top 10 Illustrations${date ? ` (Month of ${date})` : ""}:\n\n` +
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
