import { MCP_SERVER_CARD } from "@/lib/mcp"

export function GET() {
  return Response.json(MCP_SERVER_CARD, {
    headers: {
      "Content-Type": "application/mcp-server-card+json",
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
