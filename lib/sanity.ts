import { createClient } from "@sanity/client"

const projectId = "1zpftqak"
const dataset = "production"

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  useCdn: true,
})

export const isSanityConfigured = true

export interface Investment {
  _id: string
  name: string
  description: string
  shortDescription?: string
  icon: string
  url?: string
  category: string
  founded?: number
  invested?: number
  status: "active" | "exited" | "inactive"
  logo?: {
    asset: {
      url: string
    }
  }
}

export async function getInvestments(): Promise<Investment[]> {
  const query = `*[_type == "investment"] | order(name asc) {
    _id,
    name,
    description,
    shortDescription,
    icon,
    url,
    category,
    founded,
    invested,
    status,
    logo {
      asset-> {
        url
      }
    }
  }`
  
  return sanityClient.fetch(query)
}
