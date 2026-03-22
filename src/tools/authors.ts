/**
 * Pixiv Author Tools
 */

import { RPixiv } from "runtu-pixiv-sdk";
import { MCPToolResult } from "../types.js";
import { logger, logError } from "../config.js";

function unwrapAxiosData<T>(raw: unknown): T | undefined {
  if (raw && typeof raw === "object" && "data" in raw) {
    return (raw as { data: T }).data;
  }
  return raw as T | undefined;
}

export async function getAuthorInfo(
  pixiv: RPixiv,
  authorId: string
): Promise<MCPToolResult> {
  try {
    logger("Fetching author info", { authorId });
    const raw = await pixiv.getAuthorInfo(authorId);
    const body = unwrapAxiosData<{
      user?: { name?: string; id?: string | number };
      profile?: Record<string, unknown>;
    }>(raw);

    if (!body?.user) {
      return {
        content: [
          {
            type: "text",
            text: `Error: Could not retrieve author info for ID ${authorId}`,
          },
        ],
        isError: true,
      };
    }

    const u = body.user;
    const profile = body.profile ?? {};
    const formattedInfo = `
Author Profile:
Name: ${u.name ?? "Unknown"}
ID: ${u.id ?? authorId}
Premium: ${(profile as { is_premium?: boolean }).is_premium ? "Yes" : "No"}
Background: ${(profile as { background_image_url?: string }).background_image_url ?? ""}
`.trim();

    return {
      content: [
        {
          type: "text",
          text: formattedInfo,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch author info", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching author info: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

export async function getAuthorWorks(
  pixiv: RPixiv,
  authorId: string,
  type: "illust" | "manga"
): Promise<MCPToolResult> {
  try {
    logger("Fetching author works", { authorId, type });
    const raw = await pixiv.getAuthorIllusts(authorId, type);
    const body = unwrapAxiosData<{ illusts?: Array<Record<string, unknown>> }>(raw);
    const illusts = body?.illusts;

    if (!illusts || !Array.isArray(illusts)) {
      return {
        content: [
          {
            type: "text",
            text: `Error: Could not retrieve ${type} works for author ID ${authorId}`,
          },
        ],
        isError: true,
      };
    }

    const items = illusts.slice(0, 20);

    if (items.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `Author with ID ${authorId} has no ${type} works.`,
          },
        ],
      };
    }

    const formattedWorks = items
      .map(
        (work, index: number) =>
          `${index + 1}. [${(work.title as string) || "Unknown"}] ` +
          `(ID: ${work.id}, Pages: ${work.pageCount ?? 1}, ` +
          `Bookmarks: ${work.bookmarkCount ?? "N/A"})`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text:
            `Author ${type.charAt(0).toUpperCase() + type.slice(1)} Works (Top 20):\n\n` +
            formattedWorks,
        },
      ],
    };
  } catch (error) {
    logError("Failed to fetch author works", error);
    return {
      content: [
        {
          type: "text",
          text: `Error fetching author works: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
