import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { CallToolRequestSchema, isJSONRPCRequest } from "@modelcontextprotocol/sdk/types.js"
import { createPublicMcpServer, MCP_TOOL_NAMES } from "@/lib/mcp"
import { SITE_URL } from "@/lib/site"

export const runtime = "nodejs"
export const maxDuration = 15

function isAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin")
  // Native MCP clients do not ordinarily send an Origin header.
  if (!origin) return true
  if ([SITE_URL, "https://singularity.capital"].includes(origin)) return true

  if (process.env.NODE_ENV === "development") {
    try {
      const originUrl = new URL(origin)
      const requestUrl = new URL(request.url)
      const localHosts = ["localhost", "127.0.0.1", "[::1]"]
      return localHosts.includes(originUrl.hostname) &&
        localHosts.includes(requestUrl.hostname) &&
        originUrl.protocol === requestUrl.protocol &&
        originUrl.port === requestUrl.port &&
        origin === originUrl.origin
    } catch {
      return false
    }
  }
  return false
}

function responseHeaders(request: Request) {
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" })
  const origin = request.headers.get("origin")
  if (origin && isAllowedOrigin(request)) headers.set("Access-Control-Allow-Origin", origin)
  return headers
}

function rpcError(request: Request, status: number, code: number, message: string) {
  return Response.json(
    { jsonrpc: "2.0", error: { code, message }, id: null },
    { status, headers: responseHeaders(request) },
  )
}

function rejectOrigin(request: Request) {
  return rpcError(request, 403, -32000, "Origin is not allowed.")
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return rejectOrigin(request)

  const server = createPublicMcpServer()
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 64 * 1024,
  })

  try {
    await server.connect(transport)
    const handleMessage = transport.onmessage
    // SDK 1.x wraps unknown-tool errors as tool results. Preserve the protocol
    // error here, after transport validation, without bypassing body/origin limits.
    transport.onmessage = (message, extra) => {
      if (isJSONRPCRequest(message) && message.method === "tools/call") {
        const call = CallToolRequestSchema.safeParse(message)
        if (call.success && !MCP_TOOL_NAMES.some((name) => name === call.data.params.name)) {
          void transport.send({
            jsonrpc: "2.0",
            id: message.id,
            error: { code: -32602, message: "Unknown tool. Use tools/list to discover available tools." },
          }, { relatedRequestId: message.id }).catch(() => transport.close())
          return
        }
      }
      handleMessage?.(message, extra)
    }
    const response = await transport.handleRequest(request)
    for (const [key, value] of responseHeaders(request)) response.headers.set(key, value)
    return response
  } catch {
    return rpcError(request, 500, -32603, "The public information service is temporarily unavailable.")
  } finally {
    // JSON-only handling resolves after the response is complete; no SSE/session remains open.
    await server.close()
  }
}

function methodNotAllowed(request: Request) {
  if (!isAllowedOrigin(request)) return rejectOrigin(request)
  const response = rpcError(request, 405, -32000, "Use POST for MCP requests. This endpoint does not offer SSE or sessions.")
  response.headers.set("Allow", "POST, OPTIONS")
  return response
}

export const GET = methodNotAllowed
export const DELETE = methodNotAllowed

export function OPTIONS(request: Request) {
  if (!isAllowedOrigin(request)) return rejectOrigin(request)
  const headers = responseHeaders(request)
  headers.set("Allow", "POST, OPTIONS")
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS")
  headers.set("Access-Control-Allow-Headers", "Content-Type, Accept, MCP-Protocol-Version")
  return new Response(null, { status: 204, headers })
}
