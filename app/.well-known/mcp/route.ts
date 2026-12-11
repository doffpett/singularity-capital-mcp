import { MCP_SERVER } from "@/lib/mcp"
import { SITE_URL } from "@/lib/site"

export function GET() {
  return Response.json({
    version: "1.0",
    servers: [{
      ...MCP_SERVER,
      url: `${SITE_URL}/mcp`,
      transport: "streamable-http",
      authentication: { required: false },
      card: `${SITE_URL}/mcp/server-card`,
      tools: ["get_company", "list_investments", "search_investments"],
    }],
  }, {
    headers: {
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
