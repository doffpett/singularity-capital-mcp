import { createHash } from "node:crypto"
import { z } from "zod"
import type { Investment } from "@/lib/sanity"

export const investmentSearchInputSchema = z.object({
  query: z.string().trim().max(200).optional().describe("Case-insensitive text contained in a name, description, short description or category; maximum 200 characters."),
  category: z.string().trim().min(1).max(100).optional().describe("Exact category name, compared case-insensitively; maximum 100 characters."),
  status: z.enum(["active", "exited", "inactive"]).optional().describe("Filter by published investment status."),
  limit: z.number().int().min(1).max(100).default(20).describe("Number of companies per page, from 1 to 100; default 20."),
  cursor: z.string().min(1).max(2048).optional().describe("Opaque nextCursor from the previous page. Keep filters unchanged; omit to start again."),
}).strict()

export type InvestmentSearchInput = z.input<typeof investmentSearchInputSchema>
export type InvestmentPage = {
  items: Investment[]
  total: number
  limit: number
  nextCursor: string | null
  hasMore: boolean
}

export class InvestmentSearchError extends Error {
  constructor(public readonly code: "INVALID_PARAMETERS" | "INVALID_CURSOR" | "CURSOR_STALE", message: string) {
    super(message)
    this.name = "InvestmentSearchError"
  }
}

const cursorSchema = z.object({
  version: z.literal(1),
  offset: z.number().int().positive(),
  filters: z.string().regex(/^[a-f0-9]{64}$/),
  snapshot: z.string().regex(/^[a-f0-9]{64}$/),
}).strict()

function normalize(text: string) {
  return text.normalize("NFKC").toLocaleLowerCase("en")
}

function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex")
}

function compare(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0
}

/** Filter one published snapshot and return a stable, cursor-based page. */
export function searchInvestments(investments: Investment[], input: InvestmentSearchInput): InvestmentPage {
  const parsed = investmentSearchInputSchema.safeParse(input)
  if (!parsed.success) {
    throw new InvestmentSearchError("INVALID_PARAMETERS", parsed.error.issues.map((issue) => `${issue.path.join(".") || "parameters"}: ${issue.message}`).join("; "))
  }
  const { query, category, status, limit, cursor } = parsed.data
  const normalizedQuery = normalize(query ?? "")
  const normalizedCategory = category ? normalize(category) : ""
  const filters = digest({ query: normalizedQuery, category: normalizedCategory, status: status ?? "" })
  const matches = investments.filter((investment) => {
    if (status && investment.status !== status) return false
    if (normalizedCategory && normalize(investment.category) !== normalizedCategory) return false
    return !normalizedQuery || [investment.name, investment.description, investment.shortDescription ?? "", investment.category]
      .some((value) => normalize(value).includes(normalizedQuery))
  }).sort((left, right) => compare(normalize(left.name), normalize(right.name)) || compare(left._id, right._id))
  const snapshot = digest(matches)
  let offset = 0

  if (cursor) {
    let decoded: z.infer<typeof cursorSchema>
    try {
      if (!/^[A-Za-z0-9_-]+$/.test(cursor)) throw new Error("Invalid encoding")
      const bytes = Buffer.from(cursor, "base64url")
      if (bytes.toString("base64url") !== cursor) throw new Error("Invalid encoding")
      decoded = cursorSchema.parse(JSON.parse(bytes.toString("utf8")))
    } catch {
      throw new InvestmentSearchError("INVALID_CURSOR", "Invalid cursor. Omit cursor to start a new search.")
    }
    if (decoded.filters !== filters) {
      throw new InvestmentSearchError("INVALID_CURSOR", "Cursor filters do not match. Keep query, category and status unchanged, or omit cursor to start again.")
    }
    if (decoded.snapshot !== snapshot) {
      throw new InvestmentSearchError("CURSOR_STALE", "The matching portfolio changed. Omit cursor and start again to avoid missing or repeating companies.")
    }
    if (decoded.offset >= matches.length) {
      throw new InvestmentSearchError("INVALID_CURSOR", "Cursor position is outside the matching portfolio. Omit cursor to start again.")
    }
    offset = decoded.offset
  }

  const items = matches.slice(offset, offset + limit)
  const nextOffset = offset + items.length
  const hasMore = nextOffset < matches.length
  const nextCursor = hasMore
    ? Buffer.from(JSON.stringify({ version: 1, offset: nextOffset, filters, snapshot })).toString("base64url")
    : null
  return { items, total: matches.length, limit, nextCursor, hasMore }
}

/** Reject duplicate/unknown query keys instead of silently changing search meaning. */
export function investmentSearchFromUrl(url: URL): InvestmentSearchInput {
  const values: Record<string, unknown> = {}
  for (const [key, value] of url.searchParams) {
    if (key in values) throw new InvestmentSearchError("INVALID_PARAMETERS", `Parameter ${key} must appear only once.`)
    if (key === "limit") {
      if (!/^\d+$/.test(value)) throw new InvestmentSearchError("INVALID_PARAMETERS", "limit must be an integer from 1 to 100.")
      values.limit = Number(value)
    } else {
      values[key] = value
    }
  }
  const parsed = investmentSearchInputSchema.safeParse(values)
  if (!parsed.success) {
    throw new InvestmentSearchError("INVALID_PARAMETERS", parsed.error.issues.map((issue) => `${issue.path.join(".") || "parameters"}: ${issue.message}`).join("; "))
  }
  return parsed.data
}
