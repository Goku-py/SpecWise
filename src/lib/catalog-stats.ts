import { prisma } from "./prisma"

export interface CatalogStats {
  laptopCount: number
  priceCount: number
  regionCount: number
}

/**
 * Real catalog counts, computed server-side at render time — no fabricated
 * stats. A missing/unreachable database reads as zeros so pages still render.
 */
export async function getCatalogStats(): Promise<CatalogStats> {
  try {
    const [laptopCount, priceCount, regionGroups] = await Promise.all([
      prisma.laptop.count({ where: { status: "active" } }),
      prisma.laptopPrice.count(),
      prisma.laptopPrice.groupBy({ by: ["region"] }),
    ])
    return { laptopCount, priceCount, regionCount: regionGroups.length }
  } catch (e) {
    console.error("Failed to load catalog stats:", e)
    return { laptopCount: 0, priceCount: 0, regionCount: 0 }
  }
}
