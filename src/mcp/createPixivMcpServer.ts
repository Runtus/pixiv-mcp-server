/**
 * MCP server factory: one McpServer instance per HTTP request (stateless Streamable HTTP)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { RPixiv } from "runtu-pixiv-sdk";
import * as rankingsTools from "../tools/rankings.js";
import * as authorsTools from "../tools/authors.js";
import * as imagesTools from "../tools/images.js";
import * as searchTools from "../tools/search.js";
import { toCallToolResult } from "./toolResult.js";

export function createPixivMcpServer(pixiv: RPixiv): McpServer {
  const server = new McpServer(
    {
      name: "mcp-pixiv-server",
      version: "1.0.0",
    },
    { capabilities: { tools: {} } }
  );

  server.registerTool(
    "pixiv_search_illusts",
    {
      title: "Search Pixiv illustrations",
      description:
        "Search Pixiv illustrations by keywords (popular preview). Returns titles, author IDs, illust IDs, views, and bookmarks.",
      inputSchema: {
        keywords: z.string().min(1).describe("Search keywords (tags / words)"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(30)
          .optional()
          .describe("Max results to return (1–30, default 15)"),
      },
    },
    async ({ keywords, limit }) => {
      const r = await searchTools.searchIllustsByKeywords(
        pixiv,
        keywords,
        limit ?? 15
      );
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_illust_by_id",
    {
      title: "Get Pixiv illustration by ID",
      description:
        "Fetch detailed information for one illustration by Pixiv illust ID (includes image URLs and tags).",
      inputSchema: {
        illust_id: z.string().min(1).describe("Pixiv illustration ID"),
      },
    },
    async ({ illust_id }) => {
      const r = await searchTools.searchIllustById(pixiv, illust_id);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_download_image",
    {
      title: "Download Pixiv image bytes",
      description:
        "Download image data from a Pixiv CDN URL (regular/original). Returns MCP image content (base64) if under the size limit; otherwise returns an error with guidance.",
      inputSchema: {
        image_url: z.string().url().describe("Pixiv image URL (must contain pixiv)"),
        max_bytes: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Max bytes to return as image (default 2 MiB)"),
      },
    },
    async ({ image_url, max_bytes }) => {
      const r = await imagesTools.getImageStream(pixiv, image_url, max_bytes);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_daily_ranks",
    {
      title: "Pixiv daily ranking",
      description: "Top daily Pixiv illustrations (sample). Optional date YYYY-MM-DD.",
      inputSchema: {
        date: z.string().optional().describe("Date YYYY-MM-DD"),
      },
    },
    async ({ date }) => {
      const r = await rankingsTools.getDailyRanks(pixiv, date);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_weekly_ranks",
    {
      title: "Pixiv weekly ranking",
      description: "Top weekly Pixiv illustrations. Optional week anchor date YYYY-MM-DD.",
      inputSchema: {
        date: z.string().optional().describe("Week reference date YYYY-MM-DD"),
      },
    },
    async ({ date }) => {
      const r = await rankingsTools.getWeeklyRanks(pixiv, date);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_monthly_ranks",
    {
      title: "Pixiv monthly ranking",
      description: "Top monthly Pixiv illustrations. Optional month anchor date YYYY-MM-DD.",
      inputSchema: {
        date: z.string().optional().describe("Month reference date YYYY-MM-DD"),
      },
    },
    async ({ date }) => {
      const r = await rankingsTools.getMonthlyRanks(pixiv, date);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_author_info",
    {
      title: "Pixiv author profile",
      description: "Get Pixiv user profile by author ID.",
      inputSchema: {
        author_id: z.string().min(1).describe("Pixiv user ID"),
      },
    },
    async ({ author_id }) => {
      const r = await authorsTools.getAuthorInfo(pixiv, author_id);
      return toCallToolResult(r);
    }
  );

  server.registerTool(
    "pixiv_get_author_works",
    {
      title: "Pixiv author works",
      description: "List author illustrations or manga (up to 20).",
      inputSchema: {
        author_id: z.string().min(1).describe("Pixiv user ID"),
        work_type: z.enum(["illust", "manga"]).describe("illust or manga"),
      },
    },
    async ({ author_id, work_type }) => {
      const r = await authorsTools.getAuthorWorks(pixiv, author_id, work_type);
      return toCallToolResult(r);
    }
  );

  return server;
}
