import { CATALOG_PAGE_SIZE, clampPage, pageCount } from "./catalog-page"

/** Page-aware metadata for /laptops. Out-of-range and search URLs collapse to
 * the bare catalog so arbitrary ?page values never become canonical pages. */
export function catalogPageMeta(
  requestedPage: number,
  total: number,
  hasQuery: boolean
): {
  page: number
  lastPage: number
  title: string
  description: string
  canonical: string
  noindex: boolean
} {
  const lastPage = pageCount(total, CATALOG_PAGE_SIZE)
  const page = clampPage(requestedPage, total, CATALOG_PAGE_SIZE)
  const outOfRange = requestedPage > lastPage

  return {
    page,
    lastPage,
    title:
      hasQuery
        ? "Browse Laptops - SpecWise"
        : page > 1
          ? `Browse Laptops - Page ${page} - SpecWise`
          : "Browse Laptops - SpecWise",
    description: hasQuery
      ? "Browse laptops by brand or model, then open one for specs and regional price estimates."
      : page > 1
        ? `Page ${page} of ${lastPage}. Browse laptops by brand or model, then open one for specs and regional price estimates.`
        : "Browse laptops by brand or model, then open one for specs and regional price estimates.",
    canonical: hasQuery || outOfRange || page === 1 ? "/laptops" : `/laptops?page=${page}`,
    noindex: hasQuery || outOfRange,
  }
}
