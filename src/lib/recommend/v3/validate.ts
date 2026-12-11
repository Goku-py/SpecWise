/**
 * v3 validation — Zod schemas for CanonicalProfile (server-authoritative).
 * Quick and Advanced submit the same shape; skipped = absent/null.
 */
import { z } from "zod";
import { WORKLOAD_IDS } from "./types";
import { getRegion, REGIONS, REGION_CODES } from "../../regions";

const supportedRegion = z.enum(REGION_CODES as [string, ...string[]]);
const supportedCurrency = z.enum([...new Set(REGIONS.map(r => r.currency))] as [string, ...string[]]);

const workloadSelection = z.object({
  id: z.enum(WORKLOAD_IDS),
  importance: z.enum(["primary", "secondary", "occasional"]).default("secondary"),
  subprofile: z.enum(["standard", "heavy", "esports", "aaa", "both"]).nullable().default(null),
});

const requirement = z.object({
  id: z.enum([
    "budget", "os", "ram", "storage", "gpu", "vram", "weight", "battery",
    "refresh", "displaySize", "ports", "upgrade", "refurb", "cpu-cores",
    "os-prefer", "brand-prefer", "upgrade-prefer", "touch-prefer",
    "resolution-prefer", "color-prefer", "oled-prefer",
  ]),
  kind: z.enum(["hard", "target"]),
  targetClass: z.enum(["A", "B"]).optional(),
  min: z.union([z.number(), z.string()]).nullable().optional(),
  target: z.union([z.number(), z.string(), z.boolean()]).nullable().optional(),
  max: z.union([z.number(), z.string()]).nullable().optional(),
  importance: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  provenance: z.object({
    source: z.enum(["workload", "quick", "advanced"]),
    workloadId: z.enum(WORKLOAD_IDS).optional(),
    reason: z.string().min(1).max(300),
  }),
  userMust: z.boolean().default(false),
});

export const CanonicalProfileSchema = z.object({
  schemaVersion: z.literal("v3"),
  region: supportedRegion.default("US"),
  currency: supportedCurrency.default("USD"),
  workloads: z.array(workloadSelection).min(1).max(6),
  budget: z.object({
    min: z.number().min(0).max(10_000_000).nullable().default(null),
    max: z.number().min(0).max(10_000_000).nullable().default(null),
    noMax: z.boolean().default(false),
    currency: supportedCurrency.default("USD"),
  }).refine(
    (b) => b.min == null || b.max == null || b.min <= b.max,
    { message: "budget.min must be ≤ budget.max" },
  ),
  priorities: z.array(z.enum(["speed", "battery", "carry", "screen", "build", "value"])).max(2).default([]),
  requirements: z.array(requirement).max(40).default([]),
}).superRefine((profile, ctx) => {
  const currency = getRegion(profile.region).currency;
  if (profile.currency !== currency) {
    ctx.addIssue({ code: "custom", path: ["currency"], message: `Currency must be ${currency} for ${profile.region}. Confirm your budget in the shopping region's currency.` });
  }
  if (profile.budget.currency !== currency) {
    ctx.addIssue({ code: "custom", path: ["budget", "currency"], message: `Budget currency must be ${currency} for ${profile.region}.` });
  }
});

export type CanonicalProfileInput = z.infer<typeof CanonicalProfileSchema>;
