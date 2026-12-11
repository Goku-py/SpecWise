import { SCORING_VERSION_V3 } from "@/lib/recommend/v3/types"
import { siteUrl } from "@/lib/site-url"

const BASE_URL = siteUrl()

// Plain-text summary for AI readers and agents. Static content; every claim
// mirrors /methodology and the v3 engine constants.
const BODY = `# SpecWise

> SpecWise ranks laptops from a curated catalog against a user's quiz answers, using a deterministic scoring engine. It is an independent project: no paid placement, no paid ranking influence, with catalog-dependent regional price coverage.

## What the site does

- The quiz collects workloads, budget, must-haves and preferred options.
- The engine (version ${SCORING_VERSION_V3}) filters the active catalog by the hard requirements, scores what remains, and returns a ranked list with per-item strengths, compromises and confidence.
- Category pages (/category/<use-case>) run the same engine with a fixed use-case profile; they never use a second scorer.
- The catalog describes hardware specifications. Thermal behaviour, sustained GPU power (TGP), and most measured display values are not modelled.

## Scoring

Final score = 0.65 W + 0.20 C + 0.15 V.
When the user selects best value: 0.55 W + 0.20 C + 0.25 V.

- W (workload fit): weighted capability mean over the dimensions a laptop has data for -- CPU, GPU, VRAM, RAM, storage, display, battery, portability, build. Missing dimensions are excluded and the remaining weights renormalize; a gap is never scored as zero.
- C (preference fit): how well the laptop meets your operating-system preference. The model defines other preference types, but the quiz does not offer them yet. Display preferences are scored inside W. No preferences means C = 1.
- V (value): pool-local 0.5 x performance rank + 0.5 x price rank (both min-max normalised, price on a log scale), computed only within the candidate pool. Pools under four laptops, or under two priced laptops, use a neutral 0.5.

## Hard filters and relaxation

Hard filters: budget, OS, minimum RAM/storage, dedicated GPU/VRAM, required ports, and weight, battery, refresh rate, display size, CPU cores, upgradeability and new-only where set.

Relaxation runs only when fewer than three laptops pass, takes at most three steps, and is recorded in a ledger. The order is: budget (+10%), budget again (+25% cumulative), storage, memory, GPU type, VRAM, refresh rate, display size, ports, weight, battery, CPU cores, upgradeability. OS, condition and budget minimum are never relaxed. No eligible candidates returns a constraint-revision state.

## Confidence

K = 0.6 x completeness + 0.4 x price freshness. Tiers: high >= 0.80, medium >= 0.55, otherwise limited. K never multiplies the final score; a 0.005 near-tie nudge affects ordering only.

## Data caveats

- Prices may be regional estimates or provider-sourced offers depending on coverage. Missing and stale prices are identified; verify exact configurations and prices with the retailer. Value ranks displayed prices inside a pool, not the whole market.
- Thermal and sustained-power data is absent. Measured brightness, colour gamut and battery figures exist only where the catalog records them; we do not run our own hardware tests.
- Unlisted specs are unknown, not bad: they lower confidence and are excluded from W.

## Pages

- ${BASE_URL}/ -- overview and quiz entry point
- ${BASE_URL}/quiz -- the matching quiz
- ${BASE_URL}/laptops -- browsable catalog
- ${BASE_URL}/compare -- side-by-side comparison
- ${BASE_URL}/methodology -- full scoring method, filters, limitations
- ${BASE_URL}/about -- who runs the site and how to get in touch
`

export function GET() {
  return new Response(BODY, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  })
}
