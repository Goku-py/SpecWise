/**
 * Guided quiz entry point. The question registry and adapter edit the same
 * canonical V3 profile consumed by the authoritative recommendation API.
 */
"use client";

import type { CanonicalProfile } from "@/lib/recommend/v3/types";
import { QuizShell } from "@/components/quiz/quiz-shell";

export function V3Quiz({ region, sharedProfile }: { region: string; sharedProfile?: CanonicalProfile | null }) {
  return <QuizShell region={region} sharedProfile={sharedProfile} />;
}
