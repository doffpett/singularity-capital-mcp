import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getPublicInvestments, INVESTMENT_SORTS } from "@/lib/investments"
import { COMPANY_LANGUAGES, getPublicCompany, SITE_URL } from "@/lib/site"
import { investmentSearchInputSchema, InvestmentSearchError, searchInvestments } from "@/lib/investment-search"

export const MCP_TOOL_NAMES = ["get_company", "list_investments", "search_investments"] as const

export const MCP_SERVER = {
  name: "capital.singularity.www/public-information",
  title: "Singularity Capital public information",
  version: "1.2.0",
  description: "Read public company details and the published investment portfolio of Singularity Capital AS.",
  websiteUrl: `${SITE_URL}/docs`,
  icons: [{ src: `${SITE_URL}/icon-dark-32x32.png`, mimeType: "image/png", sizes: ["32x32"] }],
}

export const MCP_SERVER_CARD = {
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  ...MCP_SERVER,
  remotes: [
    {
      type: "streamable-http",
      url: `${SITE_URL}/mcp`,
      supportedProtocolVersions: ["2025-11-25", "2025-06-18", "2025-03-26"],
    },
  ],
} as const

const readOnlyAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const

const companySchema = z.object({
  name: z.string(),
  description: z.string(),
  founder: z.string(),
  location: z.string(),
  email: z.string(),
  telephone: z.string(),
  linkedin: z.string().url(),
  focus: z.array(z.string()),
  url: z.string().url(),
}).strict()

const investmentSchema = z.object({
  _id: z.string(),
  name: z.string(),
  description: z.string(),
  shortDescription: z.string().optional(),
  icon: z.string(),
  url: z.string().url().optional(),
  category: z.string(),
  founded: z.number().optional(),
  invested: z.number().optional(),
  status: z.enum(["active", "exited", "inactive"]),
  logo: z.object({ asset: z.object({ url: z.string().url() }).strict() }).strict().optional(),
}).strict()

/** A fresh instance keeps this public, read-only endpoint free of cross-request state. */
export function createPublicMcpServer() {
  const server = new McpServer(MCP_SERVER, {
    instructions:
      "Use get_company for Singularity Capital AS identity, investment focus and contact details. " +
      "Use list_investments for the public portfolio published on singularity.capital. " +
      "Use search_investments for text search, category/status filtering and cursor-based pagination. " +
      "All tools are free public reads and require no credentials. " +
      "Results are published company information; they do not provide financial advice, " +
      "private holdings, account access, trading or payment capabilities. " +
      "A failed portfolio lookup is an error, not an empty portfolio.",
  })

  server.registerTool(
    "get_company",
    {
      title: "Get company details",
      description:
        "Get the public identity, investment focus, founder and contact details of Singularity Capital AS in Bergen, Norway.",
      inputSchema: z.object({
        language: z.enum(COMPANY_LANGUAGES).optional().describe("Use nb for Norwegian Bokmål or en for English (default). Applies to the description, investment focus and location."),
      }).strict(),
      outputSchema: z.object({ company: companySchema }).strict(),
      annotations: readOnlyAnnotations,
    },
    async ({ language }) => {
      const output = { company: getPublicCompany(language) }
      return {
        content: [{ type: "text", text: JSON.stringify(output) }],
        structuredContent: output,
      }
    },
  )

  server.registerTool(
    "list_investments",
    {
      title: "List published investments",
      description:
        "List all investments published in the Singularity Capital website portfolio, including descriptions, categories, status and company links. Returns an error if the public source is unavailable.",
      inputSchema: z.object({
        sort: z.enum(INVESTMENT_SORTS).optional().describe("Use name for the published order (default) or category to group companies by category and then by name, ignoring case."),
      }).strict(),
      outputSchema: z.object({
        investments: z.array(investmentSchema),
        total: z.number().int().nonnegative(),
        source: z.string().url(),
      }).strict(),
      annotations: readOnlyAnnotations,
    },
    async ({ sort }) => {
      try {
        const investments = await getPublicInvestments(sort)
        const output = { investments, total: investments.length, source: `${SITE_URL}/portfolio` }
        return {
          content: [{ type: "text", text: JSON.stringify(output) }],
          structuredContent: output,
        }
      } catch {
        return {
          isError: true,
          content: [{
            type: "text",
            text: JSON.stringify({
              code: "PORTFOLIO_UNAVAILABLE",
              message: "The public investment portfolio is temporarily unavailable. Retry later.",
            }),
          }],
        }
      }
    },
  )

  server.registerTool(
    "search_investments",
    {
      title: "Search published investments",
      description: "Search the published portfolio by text, category and status, ordered by name then stable ID. Returns one page and an opaque nextCursor. Keep filters unchanged across pages. If the portfolio changes, restart without cursor. No credentials required.",
      inputSchema: investmentSearchInputSchema,
      outputSchema: z.object({
        items: z.array(investmentSchema),
        total: z.number().int().nonnegative(),
        limit: z.number().int().min(1).max(100),
        nextCursor: z.string().nullable(),
        hasMore: z.boolean(),
      }).strict(),
      annotations: readOnlyAnnotations,
    },
    async (input) => {
      try {
        const output = searchInvestments(await getPublicInvestments(), input)
        return { content: [{ type: "text", text: JSON.stringify(output) }], structuredContent: output }
      } catch (error) {
        const problem = error instanceof InvestmentSearchError
          ? { code: error.code, message: error.message }
          : { code: "PORTFOLIO_UNAVAILABLE", message: "The public investment portfolio is temporarily unavailable. Retry later." }
        return { isError: true, content: [{ type: "text", text: JSON.stringify(problem) }] }
      }
    },
  )

  return server
}
