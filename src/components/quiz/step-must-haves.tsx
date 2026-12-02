/**
 * Q4 — must-haves: RAM, storage, OS, plus graphics and weight only when the
 * profile makes them relevant. Prefer scores; must-have filters.
 */
"use client";

import { useV3QuizStore } from "@/store/useV3QuizStore";
import { Chip, KindNote, KindSegment, type KindChoice } from "@/components/quiz/quiz-controls";
import { OS_OPTIONS, RAM_OPTIONS, STORAGE_OPTIONS, WEIGHT_OPTIONS } from "@/components/quiz/quiz-constants";

export function StepMustHaves() {
  const store = useV3QuizStore();
  const { profile } = store;

  const gpuRelevant = profile.workloads.some((w) => ["gaming", "ai-ml", "cad-3d", "video-photo"].includes(w.id));
  const weightRelevant =
    profile.priorities.includes("carry") || profile.workloads.some((w) => w.id === "study-office");

  const ramReq = profile.requirements.find((r) => r.id === "ram");
  const storageReq = profile.requirements.find((r) => r.id === "storage");
  const osHard = profile.requirements.find((r) => r.id === "os" && r.kind === "hard");
  const osPref = profile.requirements.find((r) => r.id === "os-prefer");
  const gpuReq = profile.requirements.find((r) => r.id === "gpu");
  const weightReq = profile.requirements.find((r) => r.id === "weight");

  const ramVal = typeof ramReq?.target === "number" ? ramReq.target : typeof ramReq?.min === "number" ? ramReq.min : null;
  const ramMode: KindChoice = !ramReq ? "none" : ramReq.kind === "hard" ? "must" : "prefer";
  const storageVal = typeof storageReq?.target === "number" ? storageReq.target : typeof storageReq?.min === "number" ? storageReq.min : null;
  const storageMode: KindChoice = !storageReq ? "none" : storageReq.kind === "hard" ? "must" : "prefer";
  const osSelected = (osHard?.min ?? osPref?.target ?? null) as string | null;
  const osMode: KindChoice = osHard ? "must" : osPref ? "prefer" : "none";
  // NOTE: no Prefer for graphics — a gpu-prefer target is engine-inert
  // (nothing consumes it), so offering it would mislead. Must-have or nothing.
  const gpuMode: KindChoice = gpuReq?.kind === "hard" ? "must" : "none";
  const weightVal = typeof weightReq?.max === "number" ? weightReq.max : null;
  const weightMode: KindChoice = !weightReq ? "none" : weightReq.kind === "hard" ? "must" : "prefer";
  const weightReason = profile.priorities.includes("carry")
    ? "You said portability matters, so we're checking how heavy a laptop you're comfortable carrying."
    : "Study and work laptops move around a lot — how light should yours be?";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2 text-title text-foreground">Any must-haves?</h2>
        <p className="mb-2 text-sm leading-relaxed text-muted">Only answer what you care about — leave the rest on No preference.</p>
        <p className="text-xs leading-relaxed text-muted">
          Must-haves remove laptops that fail them. Prefer keeps them in the list but flags the shortfall.
        </p>
      </div>
      <div>
        <h3 className="mb-1 text-sm font-semibold text-foreground">How much memory (RAM)?</h3>
        <p className="mb-3 text-xs leading-relaxed text-muted">More memory keeps lots of apps and tabs running smoothly.</p>
        <div className="flex flex-wrap gap-2">
          {RAM_OPTIONS.map((gb) => (
            <Chip key={gb} active={ramVal === gb} onClick={() => store.setRam(ramVal === gb ? null : gb, ramMode === "must")}>
              {gb} GB
            </Chip>
          ))}
        </div>
        <div className="mt-3">
          <KindSegment
            legend="Memory preference strength"
            value={ramMode}
            onChange={(c) => store.setRam(c === "none" ? null : (ramVal ?? 16), c === "must")}
          />
          <KindNote mode={ramMode} preferText="Prefer — we'll flag picks that fall short in your results." mustText="Must-have — only matching laptops are shown." />
        </div>
      </div>
      <div>
        <h3 className="mb-1 text-sm font-semibold text-foreground">How much storage space?</h3>
        <p className="mb-3 text-xs leading-relaxed text-muted">Room for apps, photos, video and files.</p>
        <div className="flex flex-wrap gap-2">
          {STORAGE_OPTIONS.map((gb) => (
            <Chip key={gb} active={storageVal === gb} onClick={() => store.setStorage(storageVal === gb ? null : gb, storageMode === "must")}>
              {gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`}
            </Chip>
          ))}
        </div>
        <div className="mt-3">
          <KindSegment
            legend="Storage preference strength"
            value={storageMode}
            onChange={(c) => store.setStorage(c === "none" ? null : (storageVal ?? 512), c === "must")}
          />
          <KindNote mode={storageMode} preferText="Prefer — we'll flag picks that fall short in your results." mustText="Must-have — only matching laptops are shown." />
        </div>
      </div>
      <div>
        <h3 className="mb-1 text-sm font-semibold text-foreground">Which operating system?</h3>
        <p className="mb-3 text-xs leading-relaxed text-muted">Only Apple laptops run macOS.</p>
        <div className="flex flex-wrap gap-2">
          {OS_OPTIONS.map((os) => {
            const active = osSelected === os.value;
            return (
              <Chip key={os.value} active={active} onClick={() => store.setOs(active ? "any" : "prefer", os.value)}>
                {os.label}
              </Chip>
            );
          })}
        </div>
        <div className="mt-3">
          <KindSegment
            legend="Operating system preference strength"
            value={osMode}
            onChange={(c) => {
              if (c === "none") store.setOs("any");
              else if (osSelected) store.setOs(c, osSelected);
              // No OS chosen yet: auto-select nothing — pick a system above first.
            }}
          />
          <KindNote mode={osMode} preferText="Prefer — laptops with your system rank higher." mustText="Must-have — only matching laptops are shown. We never loosen this." />
          <p className="mt-2 text-xs leading-relaxed text-muted">Must-have is never loosened, even to show more options.</p>
        </div>
      </div>
      {gpuRelevant && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">How important is graphics power?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Needed for gaming, 3D, AI and heavy video work.</p>
          <div className="mt-3">
            <KindSegment
              legend="Graphics requirement"
              value={gpuMode}
              choices={["none", "must"]}
              mustLabel="Must-have dedicated GPU"
              onChange={(c) => store.setGpu(c === "must" ? "must" : "any")}
            />
            <KindNote mode={gpuMode} preferText="" mustText="Must-have — only matching laptops are shown." />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">Your workload can benefit from a dedicated graphics card, so we&apos;re asking.</p>
        </div>
      )}
      {weightRelevant && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">How light should it be?</h3>
          <div className="mb-3 flex flex-wrap gap-2">
            {WEIGHT_OPTIONS.map((kg) => (
              <Chip key={kg} active={weightVal === kg} onClick={() => store.setWeight(weightVal === kg ? null : kg, weightMode === "must")}>
                ≤ {kg} kg
              </Chip>
            ))}
          </div>
          <div className="mt-3">
            <KindSegment
              legend="Weight preference strength"
              value={weightMode}
              onChange={(c) => store.setWeight(c === "none" ? null : (weightVal ?? 1.5), c === "must")}
            />
            <KindNote mode={weightMode} preferText="Prefer — we'll flag picks that fall short in your results." mustText="Must-have — only matching laptops are shown." />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">{weightReason}</p>
        </div>
      )}
    </div>
  );
}
