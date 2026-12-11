import { z } from "zod";
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate";
import type { CanonicalProfile, Q3Pick, Requirement, WorkloadId } from "@/lib/recommend/v3/types";
import { getRegion, REGIONS } from "@/lib/regions";
import { advancedSectionsFor } from "@/lib/recommend/v3/quiz";
import { defaultBackend, readValidated, StorageKey, validateV3Results, writeValidated, type StorageBackend } from "@/lib/storage";
import { fingerprintProfile, validateBinding } from "@/lib/result-binding";

export const QUIZ_DRAFT_KEY = "specwise-guided-draft";
export const QUESTION_IDS = ["region", "purpose", "budget", "secondary", "gaming", "development", "priorities", "os", "expert", "ram", "storage", "graphics", "vram", "cpu-cores", "displaySize", "refresh", "battery", "weight", "ports", "upgrade", "condition", "review"] as const;
export type QuestionId = typeof QUESTION_IDS[number];
export interface AnswerOption { value: string; label: string; hint?: string }
export interface QuizQuestion { id: QuestionId; title: string; help: string; options?: AnswerOption[]; multiple?: boolean; limit?: number }
export const PURPOSE_OPTIONS: AnswerOption[] = [
  { value: "study-office", label: "Study, work & everyday life", hint: "Documents, classes, calls and browsing." },
  { value: "gaming", label: "Gaming", hint: "From competitive games to big adventures." },
  { value: "dev", label: "Coding & development", hint: "Apps, websites and software projects." },
  { value: "video-photo", label: "Photo & video editing", hint: "Creative projects and content production." },
  { value: "cad-3d", label: "Design, CAD & 3D", hint: "Modelling, engineering and rendering." },
  { value: "ai-ml", label: "AI & machine learning", hint: "Run models and experiments locally." },
];
const PRIORITIES: AnswerOption[] = [
  { value: "carry", label: "Easy to carry every day", hint: "Put portability first." },
  { value: "battery", label: "More time away from a charger", hint: "Give battery life more weight." },
  { value: "speed", label: "Speed for demanding tasks", hint: "Prioritise processing power." },
  { value: "screen", label: "A sharp, vivid screen", hint: "Give display quality more weight." },
  { value: "value", label: "The most for my money", hint: "Put more emphasis on value." },
  { value: "build", label: "A sturdy, well-built laptop", hint: "Give build quality more weight." },
];
export const QUESTIONS: Record<QuestionId, QuizQuestion> = {
  region: { id: "region", title: "Where are you shopping?", help: "We'll use local prices and currency for your shortlist.", options: REGIONS.map((r) => ({ value: r.code, label: r.label, hint: r.currency })) },
  purpose: { id: "purpose", title: "What will you mainly use it for?", help: "Choose your main activity. You can add other uses in a moment.", options: PURPOSE_OPTIONS },
  budget: { id: "budget", title: "What's your comfortable maximum?", help: "Choose a starting budget or enter your own. We'll clearly flag any suggested stretch." },
  secondary: { id: "secondary", title: "Anything else you'll use it for?", help: "Optional. These count as secondary uses; your main activity stays first.", options: PURPOSE_OPTIONS, multiple: true },
  gaming: { id: "gaming", title: "What kind of games do you play?", help: "This helps balance smooth motion with graphics power.", options: [
    { value: "esports", label: "Competitive & fast-paced", hint: "Valorant, Fortnite, racing and similar games." },
    { value: "aaa", label: "Story, worlds & rich visuals", hint: "Big single-player games and detailed worlds." },
    { value: "both", label: "A bit of both / not sure", hint: "Keep the recommendation balanced." },
  ] },
  development: { id: "development", title: "How demanding are your coding projects?", help: "Think about what you'll run locally, rather than in the cloud.", options: [
    { value: "standard", label: "Websites, apps & everyday projects", hint: "An editor, browser and a few development tools." },
    { value: "heavy", label: "Containers, VMs & large builds", hint: "Several services or heavy tools running together." },
    { value: "unknown", label: "I'm not sure yet", hint: "Start with a balanced development profile." },
  ] },
  priorities: { id: "priorities", title: "What would make it feel right?", help: "Pick up to two, or continue with a balanced recommendation.", options: PRIORITIES, multiple: true, limit: 2 },
  os: { id: "os", title: "Do you need a particular operating system?", help: "Choose a system if your apps require it. Otherwise, keep your options open.", options: [
    { value: "any", label: "I'm open / not sure", hint: "Consider every compatible option." },
    { value: "windows", label: "Windows", hint: "I need a Windows laptop." },
    { value: "macos", label: "macOS", hint: "I need an Apple laptop." },
    { value: "linux", label: "Linux", hint: "Only laptops listed with Linux in this catalog." },
    { value: "chromeos", label: "ChromeOS", hint: "I need a Chromebook." },
  ] },
  expert: { id: "expert", title: "Want to add any exact specifications?", help: "Your everyday answers are enough. Technical preferences are entirely optional.", options: [
    { value: "no", label: "I'm ready for my shortlist", hint: "Review my answers next. Any saved exact specifications stay in the review." },
    { value: "yes", label: "I know my specifications", hint: "Add memory, storage and other requirements." },
  ] },
  ram: { id: "ram", title: "How much memory do you want?", help: "Optional. A preference flags shortfalls; a requirement filters eligible laptops.", options: [{ value: "any", label: "Let my workload guide this" }, ...[16, 32, 64].map((n) => ({ value: String(n), label: `${n} GB memory` }))] },
  storage: { id: "storage", title: "How much storage do you want?", help: "Optional. Think about the apps and files you keep on the laptop.", options: [{ value: "any", label: "No exact storage preference" }, { value: "512", label: "512 GB" }, { value: "1024", label: "1 TB" }, { value: "2048", label: "2 TB" }] },
  graphics: { id: "graphics", title: "Is a dedicated graphics card required?", help: "Your workload already influences graphics ranking. Only require this if you know you need one.", options: [{ value: "any", label: "Let my workload guide this" }, { value: "must", label: "Yes, a dedicated GPU is required" }] },
  vram: { id: "vram", title: "Any graphics memory requirement?", help: "Optional. Check the VRAM needed by your local games, models or 3D tools.", options: [{ value: "any", label: "No exact VRAM preference" }, ...[6, 8, 12, 16].map((n) => ({ value: String(n), label: `${n} GB VRAM` }))] },
  "cpu-cores": { id: "cpu-cores", title: "Need a minimum number of processor cores?", help: "Optional strict filter. Core counts alone don't describe a processor's overall speed.", options: [{ value: "any", label: "Let my workload guide this" }, ...[4, 6, 8, 12, 16].map((n) => ({ value: String(n), label: `${n} or more cores` }))] },
  displaySize: { id: "displaySize", title: "Need a minimum screen size?", help: "Optional strict filter. Smaller laptops will be excluded.", options: [{ value: "any", label: "No minimum screen size" }, ...[13, 14, 15, 16, 17].map((n) => ({ value: String(n), label: `${n} inches or larger` }))] },
  refresh: { id: "refresh", title: "Any screen refresh-rate preference?", help: "Optional. We'll flag screens below your preferred refresh rate.", options: [{ value: "any", label: "No exact refresh-rate preference" }, ...[60, 120, 144, 240].map((n) => ({ value: String(n), label: `${n} Hz or higher` }))] },
  battery: { id: "battery", title: "Any battery-life target?", help: "Optional. We'll flag published battery figures below your target; real life varies by use.", options: [{ value: "any", label: "No exact battery-life target" }, ...[6, 8, 10, 12].map((n) => ({ value: String(n), label: `${n} hours or more` }))] },
  weight: { id: "weight", title: "What's the most you'd like to carry?", help: "Optional. A preference flags heavier laptops; a requirement filters them out.", options: [{ value: "any", label: "No exact weight limit" }, ...[1.3, 1.5, 1.8, 2].map((n) => ({ value: String(n), label: `Up to ${n} kg` }))] },
  ports: { id: "ports", title: "Which ports must be built in?", help: "Optional. Laptops must have every port you select.", multiple: true, options: ["usb-c", "usb-a", "hdmi", "sd-card", "ethernet", "displayport", "headphone"].map((p) => ({ value: p, label: ({ "usb-c": "USB-C", "usb-a": "USB-A", hdmi: "HDMI", "sd-card": "SD card reader", ethernet: "Ethernet", displayport: "DisplayPort", headphone: "Headphone jack" } as Record<string, string>)[p] })) },
  upgrade: { id: "upgrade", title: "Which parts must be upgradeable?", help: "Optional. Only laptops with your selected upgrade options will be eligible.", multiple: true, options: [{ value: "ram", label: "Memory can be upgraded" }, { value: "storage", label: "Storage can be expanded" }] },
  condition: { id: "condition", title: "Would you consider a refurbished laptop?", help: "A new-only requirement is kept when matching your answers.", options: [{ value: "any", label: "Yes, new or refurbished is fine" }, { value: "new", label: "New laptops only" }] },
  review: { id: "review", title: "Your next laptop, in a few words.", help: "Check your answers before we build your shortlist." },
};

export type AnswerMemory = Partial<Record<QuestionId, string>>;
export function questionPath(profile: CanonicalProfile, answers: AnswerMemory): QuestionId[] {
  const ids = profile.workloads.map((w) => w.id);
  const path: QuestionId[] = ["region", "purpose", "budget", "secondary"];
  if (ids.includes("gaming")) path.push("gaming");
  if (ids.includes("dev")) path.push("development");
  path.push("priorities", "os", "expert");
  if (answers.expert === "yes") {
    const sections = advancedSectionsFor(ids);
    path.push("ram", "storage");
    if (ids.some((id) => ["gaming", "ai-ml", "cad-3d", "video-photo"].includes(id))) path.push("graphics", "vram");
    if (sections.includes("cpu")) path.push("cpu-cores");
    if (sections.includes("display") || sections.includes("display-size")) path.push("displaySize");
    if (sections.includes("display") || sections.includes("refresh")) path.push("refresh");
    if (sections.includes("battery") || sections.includes("weight")) path.push("battery");
    if (profile.priorities.includes("carry") || ids.includes("study-office")) path.push("weight");
    if (sections.includes("ports")) path.push("ports");
    if (sections.includes("upgrade")) path.push("upgrade");
    path.push("condition");
  }
  path.push("review");
  return path;
}

export function replaceRequirement(profile: CanonicalProfile, ids: Requirement["id"][], next?: Requirement): CanonicalProfile {
  return { ...profile, requirements: [...profile.requirements.filter((r) => !ids.includes(r.id)), ...(next ? [next] : [])] };
}
export function applyChoice(profile: CanonicalProfile, id: QuestionId, value: string, required = false): CanonicalProfile {
  let p = structuredClone(profile);
  if (id === "region") {
    const region = getRegion(value);
    if (region.code !== p.region) p = { ...p, region: region.code, currency: region.currency, budget: { min: null, max: null, noMax: false, currency: region.currency }, requirements: p.requirements.filter((r) => r.id !== "budget") };
  } else if (id === "purpose") {
    const existing = p.workloads.find((w) => w.id === value);
    p.workloads = [{ id: value as WorkloadId, importance: "primary", subprofile: existing?.subprofile ?? (value === "gaming" ? "both" : value === "dev" ? "standard" : null) }, ...p.workloads.filter((w) => w.id !== value && w.importance !== "primary")];
  } else if (id === "secondary") {
    const main = p.workloads.find((w) => w.importance === "primary") ?? p.workloads[0];
    const selected = value ? value.split(",") : [];
    p.workloads = [...(main ? [{ ...main, importance: "primary" as const }] : []), ...selected.filter((v) => v !== main?.id).map((v) => p.workloads.find((w) => w.id === v) ?? { id: v as WorkloadId, importance: "secondary" as const, subprofile: v === "gaming" ? "both" as const : v === "dev" ? "standard" as const : null })];
  } else if (id === "gaming") p.workloads = p.workloads.map((w) => w.id === "gaming" ? { ...w, subprofile: value as "both" | "aaa" | "esports" } : w);
  else if (id === "development") p.workloads = p.workloads.map((w) => w.id === "dev" ? { ...w, subprofile: value === "heavy" ? "heavy" : "standard" } : w);
  else if (id === "priorities") p.priorities = (value ? value.split(",") : []).slice(0, 2) as Q3Pick[];
  else if (id === "os") p = replaceRequirement(p, ["os", "os-prefer"], value === "any" ? undefined : { id: "os", kind: "hard", min: value, importance: 2, userMust: true, provenance: { source: "quick", reason: "Operating system required by user" } });
  else if (["ram", "storage", "vram", "cpu-cores", "displaySize", "refresh", "battery", "weight"].includes(id)) {
    const n = Number(value);
    const hard = required || id === "cpu-cores" || id === "displaySize";
    p = replaceRequirement(p, [id as Requirement["id"]], value === "any" ? undefined : { id: id as Requirement["id"], kind: hard ? "hard" : "target", ...(hard ? {} : { targetClass: "A" as const }), ...(id === "weight" ? { max: n } : { target: n }), importance: 2, userMust: hard, provenance: { source: "advanced", reason: `${id} ${hard ? "required" : "preferred"}: ${n}` } });
  } else if (id === "ports" || id === "upgrade") {
    p = replaceRequirement(p, [id], !value ? undefined : { id, kind: "hard", target: value.split(",").join("+"), importance: 2, userMust: true, provenance: { source: "advanced", reason: `${id} required: ${value}` } });
  } else if (id === "graphics") p = replaceRequirement(p, ["gpu"], value === "must" ? { id: "gpu", kind: "hard", target: "dedicated", importance: 2, userMust: true, provenance: { source: "advanced", reason: "Dedicated graphics required" } } : undefined);
  else if (id === "condition") p = replaceRequirement(p, ["refurb"], value === "new" ? { id: "refurb", kind: "hard", target: "new-only", importance: 2, userMust: true, provenance: { source: "advanced", reason: "New laptops only" } } : undefined);
  // Remove only gates that actually closed. Imported refinements outside the
  // original path stay explicit in the review rather than disappearing.
  if (id === "purpose" || id === "secondary" || id === "priorities") {
    const before = new Set(questionPath(profile, { expert: "yes" }));
    const after = new Set(questionPath(p, { expert: "yes" }));
    p.requirements = p.requirements.filter((requirement) => {
      const question = requirement.id === "gpu" ? "graphics" : requirement.id === "refurb" ? "condition" : requirement.id as QuestionId;
      return !before.has(question) || after.has(question);
    });
  }
  return p;
}

export function answerFor(profile: CanonicalProfile, id: QuestionId, memory: AnswerMemory): string {
  if (id === "region") return profile.region;
  if (id === "purpose") return (profile.workloads.find((w) => w.importance === "primary") ?? profile.workloads[0])?.id ?? "";
  if (id === "secondary") return profile.workloads.filter((w) => w.id !== answerFor(profile, "purpose", memory)).map((w) => w.id).join(",");
  if (id === "priorities") return profile.priorities.join(",");
  if (id === "gaming") return profile.workloads.find((w) => w.id === "gaming")?.subprofile ?? "";
  if (id === "development") return memory.development ?? profile.workloads.find((w) => w.id === "dev")?.subprofile ?? "";
  if (id === "os") return String(profile.requirements.find((r) => r.id === "os")?.min ?? profile.requirements.find((r) => r.id === "os-prefer")?.target ?? "any");
  if (["ram", "storage", "vram", "cpu-cores", "displaySize", "refresh", "battery", "weight"].includes(id)) return String(profile.requirements.find((r) => r.id === id)?.target ?? profile.requirements.find((r) => r.id === id)?.min ?? profile.requirements.find((r) => r.id === id)?.max ?? "any");
  if (id === "ports" || id === "upgrade") return String(profile.requirements.find((r) => r.id === id)?.target ?? "").split("+").join(",");
  if (id === "graphics") return profile.requirements.some((r) => r.id === "gpu" && r.kind === "hard") ? "must" : "any";
  if (id === "condition") return profile.requirements.some((r) => r.id === "refurb") ? "new" : "any";
  return memory[id] ?? "";
}

export function budgetPresets(region: string): number[] {
  return ({ IN: [40000, 60000, 80000, 120000], US: [600, 900, 1200, 1800], GB: [500, 800, 1100, 1600], DE: [600, 900, 1300, 1800], CA: [800, 1200, 1600, 2400], AU: [1000, 1500, 2000, 3000] } as Record<string, number[]>)[region] ?? [600, 900, 1200, 1800];
}

const DraftProfileSchema = CanonicalProfileSchema.safeExtend({ workloads: z.array(CanonicalProfileSchema.shape.workloads.element).max(6) });
const draftSchema = z.object({ version: z.literal(1), profile: DraftProfileSchema, answers: z.partialRecord(z.enum(QUESTION_IDS), z.string().max(300)), current: z.enum(QUESTION_IDS) });
export type QuizDraft = z.infer<typeof draftSchema>;
export function validateQuizDraft(value: unknown): QuizDraft | null {
  const parsed = draftSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
export function cleanAnswerMemory(profile: CanonicalProfile, memory: AnswerMemory): AnswerMemory {
  const allowed = questionPath(profile, memory);
  return Object.fromEntries(Object.entries(memory).filter(([id]) => allowed.includes(id as QuestionId)));
}

/** Initial shared/draft regions are intentional; only later site changes sync.
 * If our own region action already matches the profile, keep its budget intact.
 */
export function syncExternalQuizRegion(profile: CanonicalProfile, previousSiteRegion: string | null, nextSiteRegion: string): CanonicalProfile | null {
  if (previousSiteRegion == null || previousSiteRegion === nextSiteRegion || profile.region === nextSiteRegion) return null;
  return applyChoice(profile, "region", nextSiteRegion);
}

/** Navigate to results only when the complete profile/result binding is readable.
 * Browser writes can silently fail (privacy mode or quota). Keep the draft and
 * restore the previous completed snapshot if any part of this save fails.
 */
export function saveCompletedQuiz(profile: CanonicalProfile, result: unknown, backend: StorageBackend | null = defaultBackend()): boolean {
  if (!backend || !validateV3Results(result)) return false;
  const keys = [StorageKey.V3Results, StorageKey.V3Profile, StorageKey.Binding];
  let previous: Array<string | null>;
  try { previous = keys.map((key) => backend.getItem(key)); } catch { return false; }
  const binding = { fingerprint: fingerprintProfile(profile) };
  writeValidated(StorageKey.V3Results, result, backend);
  writeValidated(StorageKey.V3Profile, profile, backend);
  writeValidated(StorageKey.Binding, binding, backend);
  const savedResult = readValidated(StorageKey.V3Results, validateV3Results, backend);
  const savedProfile = readValidated(StorageKey.V3Profile, (value) => {
    const parsed = CanonicalProfileSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
  }, backend);
  const savedBinding = readValidated(StorageKey.Binding, validateBinding, backend);
  if (JSON.stringify(savedResult) === JSON.stringify(result) && savedProfile && fingerprintProfile(savedProfile) === binding.fingerprint && savedBinding?.fingerprint === binding.fingerprint) return true;
  keys.forEach((key, index) => {
    try {
      const value = previous[index];
      if (value === null) backend.removeItem(key);
      else backend.setItem(key, value);
    } catch { /* A browser can revoke storage access midway through a save. */ }
  });
  return false;
}
