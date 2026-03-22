#!/usr/bin/env node

/**
 * MCP Pixiv Server — Fastify + MCP Streamable HTTP (@modelcontextprotocol/sdk)
 */

import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { initializePixiv, getPixiv } from "./pixivClient.js";
import { createPixivMcpServer } from "./mcp/createPixivMcpServer.js";
import { logger, logError } from "./config.js";

const PORT = parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";
const MCP_PATH = process.env.MCP_PATH || "/mcp";

async function handleMcpRequest(request: FastifyRequest, reply: FastifyReply, pixiv: ReturnType<typeof getPixiv>) {
  reply.hijack();
  const mcpServer = createPixivMcpServer(pixiv);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  try {
    await mcpServer.connect(transport);
    const body = request.method === "POST" ? request.body : undefined;
    await transport.handleRequest(request.raw, reply.raw, body);
  } catch (err) {
    logError("MCP request error", err);
    if (!reply.raw.headersSent) {
      reply.raw.writeHead(500, { "Content-Type": "application/json" });
      reply.raw.end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: {
            code: -32603,
            message: "Internal server error",
          },
          id: null,
        })
      );
    }
  } finally {
    request.raw.on("close", () => {
      void transport.close();
      void mcpServer.close();
    });
  }
}

async function main() {
  try {
    logger("Starting MCP Pixiv Server (Streamable HTTP)");

    await initializePixiv();
    const pixiv = getPixiv();

    const fastify = Fastify({
      logger: false,
    });

    fastify.route({
      method: ["GET", "POST", "DELETE"],
      url: MCP_PATH,
      handler: (request, reply) => handleMcpRequest(request, reply, pixiv),
    });

    fastify.get("/health", async () => ({ status: "ok" }));

    await fastify.listen({ port: PORT, host: HOST });
    logger(`Server listening on http://${HOST}:${PORT}`);
    logger(`MCP Streamable HTTP: ${MCP_PATH} (GET, POST, DELETE)`);
    logger(`GET /health — health check`);
  } catch (error) {
    logError("Failed to start server", error);
    process.exit(1);
  }
}

process.on("SIGINT", () => {
  logger("Received SIGINT, shutting down gracefully");
  process.exit(0);
});

process.on("SIGTERM", () => {
  logger("Received SIGTERM, shutting down gracefully");
  process.exit(0);
});

main().catch((error) => {
  logError("Unhandled error in main", error);
  process.exit(1);
});
