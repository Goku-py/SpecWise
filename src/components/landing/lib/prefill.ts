import type { CanonicalProfile, WorkloadId } from "@/lib/recommend/v3/types";
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate";
import { buildV3SharePath } from "@/lib/share";
import { WORKLOAD_LABELS } from "@/lib/workloads";

/** Display labels for workload prefill links (P0 static cards). */
export const WORKLOAD_PREFILL_META: Record<WorkloadId, { label: string; blurb: string }> = {
  dev: { label: WORKLOAD_LABELS.dev, blurb: "RAM-heavy multitasking, containers, and long compile sessions." },
  gaming: { label: WORKLOAD_LABELS.gaming, blurb: "Discrete GPU, high refresh panels, and thermal headroom." },
  "ai-ml": { label: WORKLOAD_LABELS["ai-ml"], blurb: "VRAM capacity and sustained compute for local models." },
  "video-photo": { label: WORKLOAD_LABELS["video-photo"], blurb: "Color-accurate high-resolution displays and fast storage." },
  "cad-3d": { label: WORKLOAD_LABELS["cad-3d"], blurb: "Strong graphics and plenty of memory for large assemblies." },
  "study-office": { label: WORKLOAD_LABELS["study-office"], blurb: "Light carry, all-day battery, and quiet keyboards." },
};

/**
 * Build a prefilled quiz share path for a workload. Constructs a minimal
 * CanonicalProfile (single primary workload, open budget), validates it
 * with the shared schema, and encodes it via the share helper.
 * Validation/encoding only — no ranking or matching involved.
 */
export function buildWorkloadPrefillPath(
  workloadId: WorkloadId,
  region: string,
  currency: string
): string {
  const profile: CanonicalProfile = {
    schemaVersion: "v3",
    region,
    currency,
    workloads: [
      {
        id: workloadId,
        importance: "primary",
        subprofile: workloadId === "dev" ? "standard" : workloadId === "gaming" ? "both" : null,
      },
    ],
    budget: { min: null, max: null, noMax: true, currency },
    priorities: [],
    requirements: [],
  };
  const parsed = CanonicalProfileSchema.safeParse(profile);
  if (!parsed.success) {
    throw new Error(`Invalid prefill profile for ${workloadId}: ${parsed.error.message}`);
  }
  return buildV3SharePath(parsed.data);
}
