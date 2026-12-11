import { describe, expect, it } from "vitest";
import { answerFor, applyChoice, budgetPresets, cleanAnswerMemory, QUESTIONS, questionPath, saveCompletedQuiz, syncExternalQuizRegion, validateQuizDraft } from "@/lib/quiz-flow";
import { readValidated, StorageKey, validateV3Results, type StorageBackend } from "@/lib/storage";
import { bindingStateFor, readBinding } from "@/lib/result-binding";
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate";
import { quickToProfile } from "@/lib/recommend/v3/quiz";
import { getRegion, REGIONS } from "@/lib/regions";

function base() {
  return quickToProfile({ workloads: [{ id: "study-office", importance: "primary" }], region: "US", currency: "USD", noMax: true });
}

describe("adaptive guided quiz", () => {
  it("keeps the everyday path short and asks only relevant follow-ups", () => {
    const p = base();
    expect(questionPath(p, {})).toEqual(["region", "purpose", "budget", "secondary", "priorities", "os", "expert", "review"]);
    const gaming = applyChoice(p, "purpose", "gaming");
    expect(questionPath(gaming, {})).toContain("gaming");
    expect(questionPath(gaming, {})).not.toContain("development");
    const both = applyChoice(gaming, "secondary", "dev");
    expect(questionPath(both, {})).toEqual(expect.arrayContaining(["gaming", "development"]));
    expect(questionPath(both, {})).not.toContain("vram");
    expect(questionPath(both, { expert: "yes" })).toEqual(expect.arrayContaining(["ram", "storage", "graphics", "vram", "cpu-cores", "ports", "upgrade", "condition"]));
  });

  it("every registered answer maps to a server-valid profile", () => {
    let p = applyChoice(base(), "secondary", "dev,gaming,ai-ml,cad-3d,video-photo");
    for (const q of Object.values(QUESTIONS)) {
      for (const option of q.options ?? []) {
        const changed = applyChoice(p, q.id, option.value);
        expect(CanonicalProfileSchema.safeParse(changed).success, `${q.id}: ${option.value}`).toBe(true);
      }
    }
    p = applyChoice(p, "priorities", "carry,battery");
    expect(p.priorities).toEqual(["carry", "battery"]);
  });

  it("keeps unrelated answers and clears closed branches after a parent edit", () => {
    let p = applyChoice(base(), "purpose", "gaming");
    p = applyChoice(p, "vram", "8", true);
    p = applyChoice(p, "ram", "32", true);
    p = applyChoice(p, "os", "windows");
    const before = structuredClone(p);
    p = applyChoice(p, "purpose", "study-office");
    expect(p.requirements.map((r) => r.id)).toEqual(["ram", "os"]);
    expect(before.requirements.map((r) => r.id)).toContain("vram");
    const memory = cleanAnswerMemory(p, { gaming: "aaa", purpose: "study-office", expert: "yes", vram: "8", ram: "32" });
    expect(memory).toEqual({ purpose: "study-office", expert: "yes", ram: "32" });
  });

  it("does not mutate the main use or a retained secondary's importance", () => {
    let p = applyChoice(base(), "secondary", "gaming,dev");
    p.workloads[1].importance = "occasional";
    p = applyChoice(p, "secondary", "gaming,dev,video-photo");
    expect(p.workloads[0]).toMatchObject({ id: "study-office", importance: "primary" });
    expect(p.workloads[1]).toMatchObject({ id: "gaming", importance: "occasional" });
    expect(new Set(p.workloads.map((w) => w.id)).size).toBe(p.workloads.length);
  });

  it("keeps photo and CAD port requirements while their branch is still applicable", () => {
    for (const purpose of ["video-photo", "cad-3d"]) {
      let p = applyChoice(base(), "purpose", purpose);
      p = applyChoice(p, "ports", "usb-c,hdmi");
      p = applyChoice(p, "secondary", "study-office");
      expect(p.requirements.find((r) => r.id === "ports")).toMatchObject({ kind: "hard", target: "usb-c+hdmi" });
      expect(questionPath(p, { expert: "yes" })).toContain("ports");
    }
  });

  it("removes closed display and mobility branches while preserving still-relevant specifications", () => {
    let p = applyChoice(base(), "displaySize", "16");
    p = applyChoice(p, "battery", "10");
    p = applyChoice(p, "weight", "1.3", true);
    p = applyChoice(p, "ram", "32", true);
    p = applyChoice(p, "purpose", "gaming");
    expect(p.requirements.map((r) => r.id)).toEqual(["ram"]);
    p = applyChoice(p, "refresh", "144");
    p = applyChoice(p, "priorities", "carry");
    p = applyChoice(p, "weight", "1.5", true);
    p = applyChoice(p, "priorities", "speed");
    expect(p.requirements.map((r) => r.id)).toEqual(["ram", "refresh"]);
    p = applyChoice(p, "purpose", "dev");
    expect(p.requirements.map((r) => r.id)).toEqual(["ram"]);
  });

  it("keeps imported requirements when an unrelated parent edit did not close their gate", () => {
    let p = applyChoice(base(), "purpose", "gaming");
    p = applyChoice(p, "cpu-cores", "12");
    p = applyChoice(p, "secondary", "ai-ml");
    expect(p.requirements.find((r) => r.id === "cpu-cores")).toMatchObject({ target: 12 });
    const review = applyChoice(p, "expert", "no");
    expect(review.requirements).toEqual(p.requirements);
    expect(questionPath(review, { expert: "no" })).not.toContain("cpu-cores");
    expect(QUESTIONS.expert.options?.find((o) => o.value === "no")?.hint).toContain("saved exact specifications stay");
  });

  it("replaces exact-spec strength atomically in both directions", () => {
    let p = applyChoice(base(), "vram", "8", true);
    p = applyChoice(p, "vram", "12", false);
    expect(p.requirements.filter((r) => r.id === "vram")).toEqual([expect.objectContaining({ kind: "target", target: 12, userMust: false })]);
    p = applyChoice(p, "vram", "16", true);
    expect(p.requirements.filter((r) => r.id === "vram")).toHaveLength(1);
    expect(p.requirements.find((r) => r.id === "vram")).toMatchObject({ kind: "hard", target: 16 });
    p = applyChoice(p, "vram", "any");
    expect(p.requirements.find((r) => r.id === "vram")).toBeUndefined();
  });

  it("uses supported requirement fields and round-trips their selections", () => {
    let p = applyChoice(base(), "weight", "1.5", true);
    p = applyChoice(p, "ports", "usb-c,hdmi");
    p = applyChoice(p, "upgrade", "ram,storage");
    expect(p.requirements.find((r) => r.id === "weight")).toMatchObject({ max: 1.5, kind: "hard" });
    expect(answerFor(p, "weight", {})).toBe("1.5");
    expect(answerFor(p, "ports", {})).toBe("usb-c,hdmi");
    expect(answerFor(p, "upgrade", {})).toBe("ram,storage");
  });

  it.each(REGIONS.map((r) => r.code))("clears budget without inventing FX conversion when changing region to %s", (code) => {
    const p = base();
    p.region = code === "US" ? "IN" : "US";
    p.budget = { min: 400, max: 1000, noMax: false, currency: "USD" };
    p.requirements = [{ id: "budget", kind: "hard", min: 400, max: 1000, importance: 2, userMust: true, provenance: { source: "quick", reason: "Budget" } }];
    const changed = applyChoice(p, "region", code);
    expect(changed.budget).toEqual({ min: null, max: null, noMax: false, currency: getRegion(code).currency });
    expect(changed.requirements).toEqual([]);
    expect(budgetPresets(code)).toHaveLength(4);
    expect(budgetPresets(code).every((n) => n > 0)).toBe(true);
  });
});

describe("completed quiz persistence", () => {
  const result = { schemaVersion: "v3", items: [], region: "US", currency: "USD", exhausted: true, awaitingUser: true };
  function storage(): { backend: StorageBackend; values: Map<string, string> } {
    const values = new Map<string, string>();
    return { values, backend: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: (key) => { values.delete(key); } } };
  }
  it("verifies the result and exact profile binding before permitting navigation", () => {
    const { backend } = storage();
    expect(saveCompletedQuiz(base(), result, backend)).toBe(true);
    expect(readValidated(StorageKey.V3Results, validateV3Results, backend)).toEqual(result);
    expect(bindingStateFor(base(), readBinding(backend))).toBe("bound");
  });
  it("rejects absent or silently blocked storage", () => {
    expect(saveCompletedQuiz(base(), result, null)).toBe(false);
    expect(saveCompletedQuiz(base(), result, { getItem: () => null, setItem: () => {}, removeItem: () => {} })).toBe(false);
  });
  it("restores the prior completed snapshot after a partial save without touching the draft", () => {
    const { backend, values } = storage();
    expect(saveCompletedQuiz(base(), result, backend)).toBe(true);
    values.set("specwise-guided-draft", "unfinished answers");
    const previous = new Map(values);
    const failing: StorageBackend = { ...backend, setItem: (key, value) => {
      if (key === StorageKey.V3Profile) throw new Error("quota exceeded");
      backend.setItem(key, value);
    } };
    expect(saveCompletedQuiz(applyChoice(base(), "purpose", "gaming"), { ...result, notes: ["new response"] }, failing)).toBe(false);
    expect(values).toEqual(previous);
  });
  it("does not overwrite completed results with an invalid response", () => {
    const { backend, values } = storage();
    expect(saveCompletedQuiz(base(), { error: "not a DTO" }, backend)).toBe(false);
    expect(values.size).toBe(0);
  });
});

describe("external shopping region changes", () => {
  it("keeps a shared-profile region intentional on first load", () => {
    const shared = applyChoice(base(), "region", "IN");
    expect(syncExternalQuizRegion(shared, null, "US")).toBeNull();
    expect(syncExternalQuizRegion(shared, "US", "US")).toBeNull();
  });
  it("resets budget and its hard filter only after a subsequent site region change", () => {
    const profile = base();
    profile.budget = { min: 500, max: 1200, noMax: false, currency: "USD" };
    profile.requirements = [{ id: "budget", kind: "hard", min: 500, max: 1200, importance: 2, userMust: true, provenance: { source: "quick", reason: "budget" } }];
    const changed = syncExternalQuizRegion(profile, "US", "IN");
    expect(changed?.region).toBe("IN");
    expect(changed?.currency).toBe("INR");
    expect(changed?.budget).toEqual({ min: null, max: null, noMax: false, currency: "INR" });
    expect(changed?.requirements).toEqual([]);
    expect(profile.budget.max).toBe(1200);
  });
  it("does not reset an intentional budget when the quiz's own region write is observed", () => {
    const profile = applyChoice(base(), "region", "IN");
    profile.budget = { min: null, max: 60000, noMax: false, currency: "INR" };
    expect(syncExternalQuizRegion(profile, "US", "IN")).toBeNull();
    expect(profile.budget.max).toBe(60000);
  });
});

describe("versioned quiz drafts", () => {
  it("round-trips an unfinished profile and partial answer memory", () => {
    const profile = base();
    profile.workloads = [];
    const draft = { version: 1, profile, answers: { region: "US" }, current: "purpose" };
    expect(validateQuizDraft(JSON.parse(JSON.stringify(draft)))).toEqual(draft);
  });
  it("rejects incompatible or malformed drafts without interpreting them as answers", () => {
    expect(validateQuizDraft(null)).toBeNull();
    expect(validateQuizDraft({ version: 2, profile: base(), answers: {}, current: "region" })).toBeNull();
    expect(validateQuizDraft({ version: 1, profile: base(), answers: { fake: "yes" }, current: "region" })).toBeNull();
    expect(validateQuizDraft({ version: 1, profile: { ...base(), budget: { max: -1 } }, answers: {}, current: "budget" })).toBeNull();
  });
});
