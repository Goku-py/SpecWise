import type { CatalogLaptop } from "./types"
import { osFamily } from "./os-family"
export type CatalogFilters = { q: string; brand: string; os: string; max: string; purpose: string; sort: string; priced: boolean }
export const EMPTY_FILTERS: CatalogFilters = { q: "", brand: "", os: "", max: "", purpose: "", sort: "featured", priced: false }
export function filterCatalog(items: CatalogLaptop[], filters: CatalogFilters): CatalogLaptop[] {
  const q = filters.q.trim().toLowerCase()
  const max = Number(filters.max)
  return items.filter(l => {
    if (q && !`${l.brand} ${l.model} ${l.cpuFamily} ${l.gpuModel ?? ""}`.toLowerCase().includes(q)) return false
    if (filters.brand && l.brand !== filters.brand) return false
    if (filters.os && osFamily(l.os) !== osFamily(filters.os)) return false
    if (filters.priced && l.price == null) return false
    if (filters.max && Number.isFinite(max) && max >= 0 && (l.price == null || l.price > max)) return false
    if (filters.purpose === "gaming" && l.gpuType.toLowerCase() !== "dedicated") return false
    if (filters.purpose === "portable" && (l.weight == null || l.weight > 1.6)) return false
    if (filters.purpose === "multitasking" && l.ramAmount < 16) return false
    return true
  }).sort((a, b) => {
    if (filters.sort === "price-asc") return (a.price ?? Infinity) - (b.price ?? Infinity) || a.id.localeCompare(b.id)
    if (filters.sort === "price-desc") return (b.price ?? -Infinity) - (a.price ?? -Infinity) || a.id.localeCompare(b.id)
    if (filters.sort === "lightest") return (a.weight ?? Infinity) - (b.weight ?? Infinity) || a.id.localeCompare(b.id)
    if (filters.sort === "name") return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`)
    return Number(b.isPopular) - Number(a.isPopular) || a.id.localeCompare(b.id)
  })
}
