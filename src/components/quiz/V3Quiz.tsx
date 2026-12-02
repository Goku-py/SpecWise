/**
 * V3Quiz — entry point for the quiz page. The shell owns layout, navigation,
 * URL step state and submit; the steps live in sibling files.
 */
"use client";

import type { CanonicalProfile } from "@/lib/recommend/v3/types";
import { QuizShell } from "@/components/quiz/quiz-shell";

export function V3Quiz({ region, sharedProfile }: { region: string; sharedProfile?: CanonicalProfile | null }) {
  return <QuizShell region={region} sharedProfile={sharedProfile} />;
}
