# mcp-pixiv-server

基于 [**Model Context Protocol**](https://modelcontextprotocol.io/)（MCP）的 Pixiv 工具服务：使用官方 [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk)，通过 **Streamable HTTP** 暴露工具，底层请求由 [`runtu-pixiv-sdk`](https://www.npmjs.com/package/runtu-pixiv-sdk)（本地开发可为 `file:../runtu-pixiv-sdk`）完成。

适用场景：在支持 **MCP over HTTP（Streamable HTTP）** 的宿主中，让模型搜索插画、查看排行榜与作者信息，并在需要时下载图片数据。

---

## 功能概览

| 工具名 | 说明 |
|--------|------|
| `pixiv_search_illusts` | 按关键词搜索插画（popular preview），可限制条数 |
| `pixiv_get_illust_by_id` | 按作品 ID 获取详情（含图片 URL、标签等） |
| `pixiv_download_image` | 从 Pixiv CDN URL 拉取图片，以 MCP 图片内容返回（base64，有默认大小上限） |
| `pixiv_get_daily_ranks` | 日榜（前 10） |
| `pixiv_get_weekly_ranks` | 周榜（前 10） |
| `pixiv_get_monthly_ranks` | 月榜（前 10） |
| `pixiv_get_author_info` | 作者资料 |
| `pixiv_get_author_works` | 作者作品列表（插画 / 漫画，最多 20 条） |

---

## 架构说明

- **HTTP 框架**：Fastify  
- **MCP 传输**：[Streamable HTTP](https://modelcontextprotocol.io/)（`StreamableHTTPServerTransport`，**stateless**：不维持会话 ID）  
- **每个 HTTP 请求**会新建 `McpServer` 与 transport 实例（与 SDK 示例一致）；Pixiv 客户端在进程内单例初始化一次  

对外路径默认为 **`GET/POST/DELETE /mcp`**（可用环境变量修改，见下文）。  
健康检查：**`GET /health`**。

---

## 环境要求

- **Node.js** ≥ 18（与 MCP SDK 一致）  
- 推荐使用 [**Bun**](https://bun.sh/) 运行与打包（仓库脚本默认使用 Bun）  
- 需能完成 Pixiv API 鉴权：SDK 通过环境变量 **`REFRESH_TOKEN`** 使用刷新令牌（与 [runtu-pixiv-sdk](https://github.com/Runtus/pixiv-server-ts) 行为一致）；若无则走 SDK 内置初始化流程（视网络与环境而定）  
- 若访问 Pixiv 受限，可配置 **HTTP 代理**（`PIXIV_PROXY_URL`）

---

## 安装

```bash
cd mcp-pixiv-server
npm install
# 或
bun install
```

依赖中的 `runtu-pixiv-sdk` 当前为本地路径 `file:../runtu-pixiv-sdk`；发布到 npm 前请改为正式版本号或私有 registry。

---

## 配置

复制示例环境文件并编辑：

```bash
cp .env.example .env
```

| 变量 | 说明 |
|------|------|
| `REFRESH_TOKEN` | Pixiv OAuth 刷新令牌（推荐；由 SDK 读取） |
| `PIXIV_PROXY_URL` | 可选，代理地址，例如 `http://127.0.0.1:7890` |
| `PORT` | HTTP 端口，默认 `3000` |
| `HOST` | 监听地址，默认 `0.0.0.0` |
| `MCP_PATH` | MCP 端点路径，默认 `/mcp` |
| `PIXIV_TIMEOUT` | 请求超时（毫秒），默认 `30000` |
| `PIXIV_RETRY_ATTEMPTS` / `PIXIV_RETRY_DELAY` / `PIXIV_REQUEST_DELAY` | 重试与节流相关默认值，见 `src/config.ts` |

日志仅写入 **stderr**，避免干扰 MCP 的 HTTP 响应体。

---

## 运行

开发（热重载）：

```bash
bun run dev
```

生产（直接执行源码）：

```bash
bun run start
```

打包为单文件后由 Node 运行：

```bash
bun run build
node dist/index.js
```

---

## HTTP 客户端注意事项（Streamable HTTP）

MCP Streamable HTTP 要求客户端在请求中携带：

```http
Accept: application/json, text/event-stream
```

否则会返回 `406 Not Acceptable` 一类错误。  
初始化示例（需替换为你的 `HOST`/`PORT`/`MCP_PATH`）：

```bash
curl -sS -X POST "http://127.0.0.1:3000/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'
```

成功时响应为 **SSE**（`event: message` + `data: {...}`）。

在 Cursor、Claude Desktop 或其他 MCP 宿主中配置 **Remote / HTTP MCP** 时，请使用支持 **Streamable HTTP** 的客户端，并填写完整 URL（例如 `http://localhost:3000/mcp`），按客户端文档设置 `Accept` 等头（若客户端封装了则无需手写）。

---

## 下载图片与体积限制

`pixiv_download_image` 默认仅当图片不大于 **2 MiB** 时以 MCP `image` 内容（`data` + `mimeType`）返回；超出则返回文本错误，可改用较小图床 URL（如 regular / master）或调大参数 **`max_bytes`**（在工具入参中传入）。

---

## 开发说明

- 入口：`src/index.ts`  
- MCP 注册：`src/mcp/createPixivMcpServer.ts`  
- Pixiv 初始化：`src/pixivClient.ts`  
- 工具实现：`src/tools/*.ts`  

---

## License

ISC（见 `package.json`）。
