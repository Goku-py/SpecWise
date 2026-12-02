/**
 * User-facing laptop naming. Visitors should see a product name and a plain
 * purpose, not a SKU or a raw configuration string.
 */

const SKU_PATTERNS: readonly RegExp[] = [
  /\s+[A-Z0-9]{2,}#[A-Z0-9]+$/i,
  /\s+[A-Z]{2,}\d{2,}[A-Z0-9-]*$/i,
  /\s+[A-Z0-9]{4,}-[A-Z0-9-]+$/i,
  /\s+[A-Z0-9]{8,}$/i,
  /\s+UN\.[A-Z0-9.]+$/i,
  /\s+NP[A-Z0-9-]+$/i,
]

/** Remove trailing retailer/SKU codes and edition noise from a model name. */
export function cleanModelName(model: string): string {
  let name = model.replace(/\s+/g, " ").trim()
  for (const pattern of SKU_PATTERNS) {
    name = name.replace(pattern, "")
  }
  name = name
    .replace(/\s+\((?:1st|2nd|3rd|4th|5th|6th|7th|8th|9th|10th) Edition\)$/i, "")
    .replace(/\s+\((?:19|20)\d{2}\)$/i, "")
    .replace(/\s+\((13|14|15|16|17)(?:\.\d)?-inch,\s*([^)]*),\s*(?:19|20)\d{2}\)/i, " $1-inch $2")
    .replace(/\s+\b(?:Intel|AMD)\b$/i, "")
    .replace(/\s+/g, " ")
    .trim()
  return name || model
}

export interface LaptopDisplayFacts {
  brand: string
  model: string
  gpuType?: string
  displaySize?: number | null
  weight?: number | null
  isTouchscreen?: boolean
  displayRefreshRate?: number
}

/** A short, human purpose label shown under the product name. */
export function friendlyUseCase(laptop: LaptopDisplayFacts): string {
  const text = `${laptop.brand} ${laptop.model}`.toLowerCase()
  if (/surface pro/.test(text)) return "2-in-1 tablet"
  if (/rog|legion|predator|nitro|katana|raider|titan|victus|omen|blade|tuf|strix|zephyrus|loq|alienware/.test(text)) {
    return "Gaming laptop"
  }
  if (/flip|2-in-1|yoga|spectre x360/.test(text)) {
    return "2-in-1 laptop"
  }
  if (/thinkpad|elitebook|probook|latitude|zbook|expertbook|thinkbook|dell pro|omnibook/.test(text)) {
    return "Work laptop"
  }
  if (/macbook pro|zenbook|proart|studio|creator|xps|spectre|galaxy book.*(pro|ultra)|surface laptop/.test(text)) {
    return "Creative laptop"
  }
  if ((laptop.displaySize ?? 99) <= 14.5 && (laptop.weight ?? 99) <= 1.6) {
    return "Light everyday laptop"
  }
  return "Everyday laptop"
}

/** Plain-language configuration for a detail page or compact result row. */
export function friendlyConfiguration(laptop: {
  ramAmount?: number
  storageAmount?: number
  displaySize?: number
  variant?: string | null
}): string | null {
  const parts: string[] = []
  if (typeof laptop.displaySize === "number") parts.push(`${laptop.displaySize}-inch`)
  if (typeof laptop.ramAmount === "number") parts.push(`${laptop.ramAmount}GB memory`)
  if (typeof laptop.storageAmount === "number") {
    const storage = laptop.storageAmount >= 1024 ? `${laptop.storageAmount / 1024}TB` : `${laptop.storageAmount}GB`
    parts.push(`${storage} storage`)
  }
  return parts.length > 0 ? parts.join(" · ") : null
}

/** Same helper for the frozen DTO, whose specs live in a record. */
export function friendlyConfigurationFromSpecs(specs: Record<string, unknown>): string | null {
  const number = (key: string) => (typeof specs[key] === "number" ? (specs[key] as number) : undefined)
  return friendlyConfiguration({
    ramAmount: number("ramAmount"),
    storageAmount: number("storageAmount"),
    displaySize: number("displaySize"),
  })
}
