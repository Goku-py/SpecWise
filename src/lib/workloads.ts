import type { WorkloadId } from "@/lib/recommend/v3/types";

/** Canonical workload order and labels, shared by the quiz and the landing page. */
export const WORKLOAD_IDS: readonly WorkloadId[] = [
  "dev",
  "gaming",
  "ai-ml",
  "video-photo",
  "cad-3d",
  "study-office",
] as const;

export const WORKLOAD_LABELS: Record<WorkloadId, string> = {
  dev: "Coding & software",
  gaming: "Gaming",
  "ai-ml": "AI & machine learning",
  "video-photo": "Video & photo editing",
  "cad-3d": "3D & design work",
  "study-office": "Study, work & everyday use",
};
