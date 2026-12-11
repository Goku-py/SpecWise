# SpecWise website rebuild — research, audit and execution proposal

Date: 11 December 2026. Status: approved and implemented; rendered release QA remains blocked by a saved browser permission. See [delivery report](../reports/WEBSITE-REBUILD-2026-12-11.md) for actual validation and limitations. The sections below retain the approved proposal as the scope baseline.

## 1. Goal and scope

Rebuild every existing page into a coherent, professional laptop buying assistant. Make discovery engaging through clear choices, responsive feedback and purposeful motion. Replace the current grouped questionnaire with an Akinator-inspired, one-question-at-a-time guided flow.

Keep Next.js, React, the existing V3 canonical profile, server-authoritative ranking, regional pricing, sharing, result binding, slugs and SEO routes. Correct recommendation and data defects before styling their output. A new framework or wholesale database replacement is unnecessary for this rebuild.

## 2. Evidence and limits

Three specialist agents independently reviewed quiz/results, technical behavior and all page surfaces. The coordinator reviewed their findings against the code and researched interaction guidance.

- Unit tests: 32 files passed; 325 tests passed, 9 skipped.
- TypeScript: `npx tsc --noEmit` passed.
- ESLint: `npm run lint` passed.
- Git reported a clean working tree before this proposal. A command-local safe-directory exception was needed to read status; global Git settings were not changed.
- No database mutations, deployments or provider price calls were performed. API integration tests, production build and browser E2E have not been verified in this review.
- The in-app browser's localhost showed another service; the workspace server's LAN address timed out. No live SpecWise visual inspection is claimed. Rendered QA remains an execution requirement.
- Older documentation is point-in-time evidence. In particular, the December 1 v4 draft says settings does not exist and the quiz is monolithic; both claims are stale. This proposal should become the current rebuild reference after approval.

## 3. Prioritized fixes

Priorities indicate implementation order; static code findings are distinguished from live production incidents.

| Priority | Finding | Evidence | Resolution and verification |
|---|---|---|---|
| P1 | Admin sign-out deletes a different cookie path from login | `src/app/admin/actions.ts:39–51`; installed cookie implementation emits root-path deletion | Delete with matching `/admin` path; login/logout/revisit regression |
| P1 | Public detail lookups lack consistent publication filtering | `src/app/api/laptops/[id]/route.ts:21`, `src/lib/catalog-cache.ts:51,89` | Exclude drafts in shared public queries; authenticated admin queries remain separate; archived URLs get an explicit unavailable state and no recommendation eligibility |
| P1 | Exhausted recommendations use all active laptops, potentially violating immutable requirements | `src/lib/recommend/v3/engine.ts:206–210`, `src/app/results/results-view-v3.tsx:129–160` | Return an explicit constraint-resolution state; never present a violating alternative as a normal match; test OS, condition and minimum-budget invariants |
| P1 | VRAM hard filter survives switching to a preference | `advanced-panel.tsx:87–90`, `useV3QuizStore.ts:328–334`; local reproducer confirms duplicate hard/target entries | Atomically replace requirement strength/value by identity; test transitions both ways |
| P1 | Price sync has inadequate default throughput and can repeatedly select unsuccessful rows | `api/cron/update-prices/route.ts:43,93–142`, daily `vercel.json` schedule | Track attempts independently of price snapshots; bounded timeouts, retries and fair queue/cursor; test failed and unpriced products do not starve others |
| P1 risk | First provider search result is accepted without configuration verification | `src/lib/price-sync.ts:110` | Require verified product/configuration identity; quarantine ambiguity; provider behavior was not live-tested |
| P2 | JSON `null` reaches unguarded property access | `src/app/api/quiz/route.ts:34–35` | Validate non-null request envelope before access; return 400 |
| P2 | Unfinished quiz drafts are not saved | `quiz-shell.tsx:76–84,155–156` | Versioned draft state separate from submitted profile/results; reload and resume tests |
| P2 | Region changes preserve the number while changing its currency | `useV3QuizStore.ts:192–200` | Reconfirm or reset budget; never silently reinterpret it or invent FX conversion |
| P2 | Budget field validation differs from final API validation | `useV3QuizStore.ts:45`, `recommend/v3/validate.ts` | Shared constraints and question-level errors |
| P2 | Workload edits can overwrite manually selected importance | `useV3QuizStore.ts:153` | Explicit main purpose; preserve unrelated secondary choices |
| P2 | Keyboard focus does not reliably follow normal quiz navigation | `quiz-shell.tsx:125–135` | Focus new question heading after navigation and announce errors |
| P2 | Stock, expiry and price provenance do not travel consistently through writes and snapshots | `db/catalog.ts:291`, cron `:142`, detail page `:135–180` | Shared offer contract; no stale offer marked purchasable in structured data |
| P2 | Low-contrast dark danger buttons and tiny tertiary text | `ui/button.tsx:30`, `globals.css:149`; dark danger text approximately 2.03:1 | Semantic foreground tokens; verify contrast in both themes |
| P2 | Empty catalog announces searching; search is not URL-backed | `catalog-view.tsx:47,178,201` | Distinct loading/empty/error states; URL-backed search/filter/sort |
| P2 | Comparison focus and table semantics are incomplete | `compare-table.tsx:140,193` | Visible focus and scoped table headers; aligned mobile differences |
| P2 | Admin missing prices become zero; gallery lacks image failure recovery | `admin/page.tsx:67,157`, `ui/detail-gallery.tsx:70` | Preserve null and reuse reliable image fallback behavior |
| P3 | Lowercase region validation and query normalization differ | `regions.ts:23`, `api/laptops/route.ts:26–51` | Normalize at the request boundary |
| P3 | Failed cookie persistence can leave optimistic region state | `region-store.ts:89–94` | Roll back on every failure path |

Additional review items: production CSP permits inline/eval scripts; IP throttling depends on trusted forwarding headers; tiny public search queries can return the whole catalog. Verify deployment assumptions before changing these policies. Existing technical preference targets also do not all affect ranking: each new quiz answer needs a documented engine effect or an honest result-check label.

## 4. Research translated into design decisions

1. **One clear question at a time.** GOV.UK recommends a question protocol, asking only necessary information, explaining why it is needed, and allowing uncertainty when valid. Apply this to every quiz question. [Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
2. **Reveal complexity when requested.** Keep advanced specifications and score mechanics secondary. [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
3. **Borrow Akinator's interaction rhythm.** Sequential relevant questions and uncertainty options are useful inspiration. The research describes Akinator's questioning, not a guaranteed conversion benefit or an algorithm we can copy. [Akinator question-asking study](https://www.mdpi.com/2504-2289/7/1/26)
4. **Give users control of motion.** Respect OS and site motion preferences; disable nonessential movement. [W3C animation guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
5. **Protect responsiveness.** Target LCP ≤2.5s, INP ≤200ms and CLS ≤0.1. Field acceptance uses the 75th percentile separately for mobile and desktop; local lab checks are proxies, not proof of field performance. [Web Vitals](https://web.dev/articles/vitals)

## 5. Proposed visual direction

**Subsequent user direction:** after reviewing the first implementation, the user requested inspiration from [Awwwards](https://www.awwwards.com/websites/) and [Site of Sites](https://www.siteofsites.co/?p=1). The delivered direction supersedes the original blue/card treatment below: a hardware field guide with off-white/ink surfaces, rust accents, acid-green highlights, oversized Jost headings, serif italic accents, open hairline structure, numbered purpose rows and an original interactive laptop study. The coordinator inspected both galleries and Stripe Press, featured on Site of Sites. Assets and code were not copied. The original proposal below remains the approval history.

Professional technology buying guide: soft neutral surfaces, deep ink text, a saturated blue accent, generous spacing, deliberate rounded cards and clear product imagery. Preserve recognizable SpecWise branding while modernizing navigation, typography and component hierarchy.

- Strong display headings; readable 16px body copy; essential metadata generally 14px or larger.
- Consistent layout widths, spacing scale, buttons, inputs, selection cards, badges, sheets, tables and empty states.
- Light and dark themes designed together.
- Homepage hero: “Find the laptop that fits your life,” primary quiz CTA, secondary browse CTA and an interactive example of turning everyday needs into a shortlist. Examples must be visibly identified as examples.
- Product photos only when verified for the configuration. Clearly label representative images; give unavailable imagery a designed fallback.
- Move formulas into expandable methodology. Lead with usefulness, budget and trade-offs.
- Keep heavy 3D opt-in on product details; the primary buying journey stays fast.

Motion specification:

| Interaction | Intended behavior |
|---|---|
| Buttons and answer selection | 120–180ms feedback; clear selected state |
| Quiz questions and panels | 220–320ms directional opacity/transform transition; stable container |
| Homepage entrances | 400–600ms restrained reveals, once; content available without animation |
| Results and comparison | Brief reveal/reorder feedback where useful; preserve focus and scroll |
| Loading | Stable skeleton dimensions; immediate real progress/status, no artificial delay |
| Reduced motion | Instant state changes or simple fades; no parallax or decorative movement |

These are proposed design values, not research-derived guarantees. Engagement will be evaluated through task success and voluntary completion.

## 6. Conversational quiz specification

Use deterministic branching first. This supplies an adaptive experience without adding an LLM dependency or duplicating ranking in the browser.

Example path:

1. Confirm shopping region, defaulting visibly to the current site region.
2. “What will you mainly use it for?” Large everyday purpose choices; one main purpose.
3. “What is your comfortable maximum budget?” Local presets and custom entry; optional flexible-budget choice.
4. Relevant workload follow-up: gaming type, editing workload, development intensity, or other supported engine dimensions. Skip irrelevant questions.
5. “Will you use it for anything else?” Optional secondary activities.
6. “How often will you carry it?” Everyday wording mapped to portability preferences.
7. “How long will you work away from a charger?” Ask only with a defined supported engine mapping.
8. Required apps/OS, screen preference and priorities where they materially change recommendations.
9. Optional “I know my specifications” refinement path.
10. Editable summary, then “Find my matches.”

Target roughly 6–10 questions on typical paths, subject to branch tests and usability review. Show truthful phase progress rather than a fabricated fixed percentage. Do not ask a question with no supported effect.

Interaction rules:

- One question, one short help sentence, a few large answer controls and visible Back.
- “Not sure” where meaningful; unknown never silently becomes “No.”
- Use purpose-specific options for budget and activities. Binary questions can use Yes / No / Not sure; add “Probably” only when its softer effect is defined.
- Answer selection stays explicit; Continue advances. Optional keyboard shortcuts must not interfere with text fields.
- Native history and in-app Back work; versioned drafts survive refresh.
- Editing a parent answer invalidates only dependent answers and explains any reconfirmation.
- Region changes require budget reconfirmation.
- Advanced strength choices use plain wording: “Would be nice” versus “Required.”
- No fake remaining-laptop counter or confidence percentage. Add a count only if a server endpoint computes an honest value.
- Conflicts lead to an explanation and explicit edits. A normal winner appears only when its eligibility is valid.

Architecture: typed question registry, pure branch/navigation functions, answer history, versioned draft storage, answer-to-canonical-profile adapter, shared validation, reusable accessible answer controls. Keep `/api/quiz` as the authoritative recommendation boundary. Add a discriminated conflict/results state to the DTO if needed and update every consumer together.

## 7. Every-page delivery matrix

| Surface | Rebuild deliverable |
|---|---|
| `/` | Buyer-focused hero, animated discovery example, purpose entry points, concise method/trust sections, clear next action |
| `/quiz` | Guided adaptive experience described above, full mobile and keyboard support |
| `/results` | One leading recommendation and two alternatives; price/budget/why/trade-off first, evidence on demand; conflict and stale states |
| `/laptops` | URL-backed search, budget/brand/OS/use filters where supported, sorting and compare tray; consistent pagination/counts |
| `/category/[useCase]` | All existing category variants, useful introductions, explicit preset assumptions, personalize action |
| `/laptops/[id]` | Gallery, practical highlights, fit, specification groups, trustworthy offers/freshness, compare action, optional 3D |
| `/compare` | Search/select products, clear empty state, persistent selection and useful mobile controls |
| `/compare/[slugs]` | Aligned differences, sticky identities, understandable verdict, accessible comparison table |
| `/about`, `/methodology` | Shared readable content layout; traceable claims and expandable technical explanation |
| `/settings` | Cohesive grouped region, appearance, motion and saved-data controls; reliable feedback |
| `/privacy`, `/terms` | Shared legal template; reconcile claims with actual collection and storage |
| `/admin` | Consistent admin shell, missing-data labels, search/pagination and working logout |
| `/admin/laptops/new`, `/admin/laptops/[id]/edit` | Grouped accessible forms, clear validation and safe navigation |
| `/styleguide` | Current design/component reference; retain development-only policy |
| 404, errors, loading, empty/offline/no-price states | Shared recovery patterns and stable loading geometry |
| Metadata, icons, OG, sitemap, robots, manifest, llms.txt | Preserve routes and update branding/claims/structured data alongside pages |

## 8. Execution sequence and multi-agent ownership

The coordinator owns integration and shared contracts. With four concurrent slots, at most three specialist agents run alongside the coordinator. Agents receive exclusive file ownership per phase; shared files have one designated editor. Independent review follows integration.

| Phase | Work | Ownership and dependency | Completion gate |
|---|---|---|---|
| 0 | Record approved scope, route baseline, fixture cases, design/motion tokens and interface contracts | Coordinator; all later work depends on this | One current plan, page checklist and explicit contracts |
| 1 | Auth/publication fixes, engine constraint behavior, quiz state defects, API/price correctness | Agent A backend/data; Agent B quiz state; Agent C regression review; coordinator integrates | Targeted regressions and engine invariants pass |
| 2 | Shared primitives, shell, typography, themes and motion | Agent A design foundation; Agent B quiz registry/adapter without global CSS edits; Agent C content/data preparation | Shared components usable; branch/profile mapping tested |
| 3 | Main site rebuild and conversational quiz | Agent A home/catalog/category; Agent B quiz; Agent C results/detail/compare; coordinator owns shared shell | Complete buying journey on all primary routes |
| 4 | Secondary/admin/system pages, SEO and documentation | Reassign agents by route ownership; shared imports integrated centrally | Every row in the page matrix complete |
| 5 | Cross-route QA, independent review, performance and accessibility fixes | Agents review surfaces they did not implement; coordinator closes defects | Required checks pass; evidence and remaining limits recorded |

Use an isolated `codex/` branch/worktree if supported by workspace permissions, attach it to this chat, and preserve existing user work. Keep changes in reviewable phase commits. A branch/worktree operation that requires permission will use the actual tool approval mechanism. Do not treat the old plans as authorization to deploy or seed a production database.

## 9. Verification and release criteria

- TypeScript, lint, unit tests and production build pass.
- Targeted tests cover logout cookie scope, publication filtering, malformed request envelopes, VRAM transitions, immutable eligibility, region/budget behavior, draft recovery, branches/backtracking and deterministic profile mapping.
- API integration uses a confirmed disposable/QA database; never run mutation tests against an unidentified production connection.
- E2E: home → quiz → results → detail → compare; browse filters/history; review edits; resume; uncertain answers; no matches; all six supported regions; failed requests and retry.
- Every page template checked at 360px, 768px and 1440px, both themes and reduced motion; include representative dynamic variants and state combinations.
- Keyboard and screen-reader semantics: visible focus, appropriate labels, error announcements, heading focus, table headers, accessible sheets and no focus traps.
- Contrast target: WCAG AA; adopt disableable nonessential motion as an additional requirement.
- Images cannot shift the layout or strand broken content; no missing price shown as zero; stale/unavailable offers match visible copy and structured data.
- Measure representative mobile and desktop performance; record field targets separately from local lab results.
- Keep existing slugs/canonicals and verify sitemap, redirects and JSON-LD. Avoid layout-source-string assertions that merely lock old markup.
- Final delivery includes screenshots or accessible preview, test results, issue closure list and any remaining external-data limitations. Deployment remains a separate action unless explicitly requested.

## 10. Approval record

The user approved multi-agent execution and later amended the visual direction as recorded in section 5. Framework replacement, accounts, new paid services, full database-domain migration and production deployment remain outside this delivery.
