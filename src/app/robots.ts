import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site-url"

const BASE_URL = siteUrl()

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/results"],
    },
    sitemap: new URL("/sitemap.xml", BASE_URL).toString(),
  }
}
