/**
 * Licensed illustrative photography (Unsplash License).
 *
 * These are NOT product photos and never claim to be the exact model. They are
 * deterministic stand-ins so every catalog surface has a real image while the
 * catalog has no verified product photography. Unsplash permits commercial use
 * without attribution; the site still credits the source and labels every image
 * "Illustrative".
 *
 * When a verified imageUrl exists, ProductImage uses it instead of this module.
 */

export const ILLUSTRATIVE_PHOTOS = [
  "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1484788984921-03950022c9ef?auto=format&fit=crop&w=800&q=70",
  "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=70",
] as const

/** Stable pick per laptop name so the same device keeps the same stand-in. */
export function illustrativePhotoFor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return ILLUSTRATIVE_PHOTOS[hash % ILLUSTRATIVE_PHOTOS.length]
}

export const ILLUSTRATIVE_CREDIT_URL = "https://unsplash.com/license"
