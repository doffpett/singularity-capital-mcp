import { z } from "zod"
import { sanityClient, type Investment } from "@/lib/sanity"

const optionalText = z.string().nullish().transform((value) => value ?? undefined)
const optionalYear = z.number().int().min(1000).max(9999).nullish().transform((value) => value ?? undefined)

function publicUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
      return url.href
    }
  } catch {
    // A malformed optional link must not become an executable or broken link in the UI.
  }
  return undefined
}

const investmentSchema = z.object({
  _id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  shortDescription: optionalText,
  icon: z.string(),
  url: z.string().nullish().transform(publicUrl),
  category: z.string(),
  founded: optionalYear,
  invested: optionalYear,
  status: z.enum(["active", "exited", "inactive"]),
  logo: z.object({
    asset: z.object({ url: z.string().nullish() }).nullish(),
  }).nullish().transform((value) => {
    const url = publicUrl(value?.asset?.url)
    return url ? { asset: { url } } : undefined
  }),
})

const responseSchema = z.object({ result: z.array(investmentSchema) })

export const INVESTMENT_SORTS = ["name", "category"] as const
export type InvestmentSort = typeof INVESTMENT_SORTS[number]

export function sortPublicInvestments(investments: Investment[], sort: InvestmentSort = "name"): Investment[] {
  // Keep the legacy CMS name order exactly, including its handling of equal names.
  if (sort === "name") return investments
  const compare = (left: string, right: string) => left.toLowerCase().localeCompare(right.toLowerCase(), "en")
  return [...investments].sort((left, right) =>
    compare(left.category, right.category)
    || compare(left.name, right.name)
    || left._id.localeCompare(right._id, "en"),
  )
}

const query = `*[_type == "investment"] | order(name asc) {
  _id, name, description, shortDescription, icon, url, category,
  founded, invested, status, logo { asset-> { url } }
}`

/** Public CMS data shared by the website, REST API and MCP tools. */
export async function getPublicInvestments(sort: InvestmentSort = "name"): Promise<Investment[]> {
  const { projectId, dataset, apiVersion } = sanityClient.config()
  const url = new URL(`https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}`)
  url.searchParams.set("query", query)

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    next: { revalidate: 3600, tags: ["investments"] },
  })

  if (!response.ok) throw new Error(`Portfolio source returned HTTP ${response.status}`)

  // Reject malformed source responses rather than substituting invented investments.
  return sortPublicInvestments(responseSchema.parse(await response.json()).result, sort)
}
