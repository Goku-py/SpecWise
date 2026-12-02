import type { Metadata } from "next"
import { ResultsViewV3 } from "./results-view-v3"

export const metadata: Metadata = {
  title: "Your match report — SpecWise",
  description:
    "Your ranked laptop short list with the reasoning, trade-offs, confidence and constraint ledger attached.",
  // Results are stored client-side per visitor: never index or follow them.
  robots: { index: false, follow: false },
}

export default function ResultsPage() {
  return <ResultsViewV3 />
}
