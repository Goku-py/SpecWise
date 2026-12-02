/** Option lists shared by the quiz steps and the advanced panel. */
import { Briefcase, Box, Brain, Clapperboard, Code2, Gamepad2 } from "lucide-react";
import type { ComponentType } from "react";
import type { Q3Pick, WorkloadId, WorkloadImportance } from "@/lib/recommend/v3/types";
import { WORKLOAD_LABELS } from "@/lib/workloads";

export const WORKLOAD_CARDS: Array<{
  id: WorkloadId;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: "dev", label: WORKLOAD_LABELS.dev, description: "Apps, websites, code. Needs a fast processor and plenty of memory.", icon: Code2 },
  { id: "gaming", label: WORKLOAD_LABELS.gaming, description: "Play games, from competitive shooters to big story adventures.", icon: Gamepad2 },
  { id: "ai-ml", label: WORKLOAD_LABELS["ai-ml"], description: "Run or train AI models on your own machine. Needs strong graphics.", icon: Brain },
  { id: "video-photo", label: WORKLOAD_LABELS["video-photo"], description: "Cut video, edit photos. Needs a great screen and room for files.", icon: Clapperboard },
  { id: "cad-3d", label: WORKLOAD_LABELS["cad-3d"], description: "Model, render, CAD. Needs strong graphics.", icon: Box },
  { id: "study-office", label: WORKLOAD_LABELS["study-office"], description: "Documents, classes, browsing, video calls. Battery and portability matter.", icon: Briefcase },
];

export const Q3_OPTIONS: Array<{ id: Q3Pick; label: string; hint: string }> = [
  { id: "speed", label: "Speed", hint: "Fast for demanding work" },
  { id: "battery", label: "Battery life", hint: "Lasts all day unplugged" },
  { id: "carry", label: "Light & portable", hint: "Easy to carry around" },
  { id: "screen", label: "Great screen", hint: "Sharp and vivid display" },
  { id: "build", label: "Solid build", hint: "Feels durable, built to last" },
  { id: "value", label: "Good value", hint: "The most for my money" },
];

export const RAM_OPTIONS = [16, 32, 64];
export const STORAGE_OPTIONS = [512, 1024, 2048];
export const OS_OPTIONS = [
  { value: "windows", label: "Windows" },
  { value: "macos", label: "macOS" },
  { value: "linux", label: "Linux" },
  { value: "chromeos", label: "ChromeOS" },
];
export const WEIGHT_OPTIONS = [1.3, 1.5, 1.8, 2.0];
export const PORT_OPTIONS = ["usb-c", "usb-a", "hdmi", "sd-card", "ethernet", "displayport", "headphone"];
export const IMPORTANCE: WorkloadImportance[] = ["primary", "secondary", "occasional"];
