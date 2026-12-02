/**
 * AdvancedPanel — optional fine-tuning; only sections the workloads justify
 * are shown. Writes the same CanonicalProfile the quick steps edit.
 */
"use client";

import { useV3QuizStore } from "@/store/useV3QuizStore";
import { advancedSectionsFor } from "@/lib/recommend/v3/quiz";
import { Chip } from "@/components/quiz/quiz-controls";
import { PORT_OPTIONS } from "@/components/quiz/quiz-constants";
import type { Requirement } from "@/lib/recommend/v3/types";

export function AdvancedPanel() {
  const store = useV3QuizStore();
  const { profile } = store;
  const sections = advancedSectionsFor(profile.workloads.map((w) => w.id));
  const has = (s: string) => sections.includes(s);
  const req = (id: Requirement["id"], kind?: Requirement["kind"]) =>
    profile.requirements.find((r) => r.id === id && (!kind || r.kind === kind));

  const upsert = (r: Requirement) => store.upsertRequirement(r);
  const numTarget = (id: Requirement["id"], target: number | null, extra?: Partial<Requirement>) => {
    if (target == null) store.removeRequirements([id]);
    else upsert({ id, kind: "target", targetClass: "A", importance: 2, target, provenance: { source: "advanced", reason: `${id} preferred ≥${target}` }, userMust: false, ...extra });
  };

  const portsReq = req("ports");
  const ports = typeof portsReq?.target === "string" ? (portsReq.target as string).split("+").filter(Boolean) : [];
  const devSel = profile.workloads.find((w) => w.id === "dev");
  const refurbHard = req("refurb", "hard");
  const vramHard = req("vram", "hard");
  const vramTarget = req("vram", "target");
  const refreshHard = req("refresh", "hard");
  const refreshTarget = req("refresh", "target");
  const coresHard = req("cpu-cores", "hard");
  const batteryHard = req("battery", "hard");
  const batteryTarget = req("battery", "target");
  const sizeHard = req("displaySize", "hard");

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <h2 className="mb-2 text-title text-foreground">Fine-tune your match (optional)</h2>
        <p className="text-sm leading-relaxed text-muted">Skip anytime — Quick already gives you a strong profile. These details only appear because of your workloads.</p>
      </div>

      {devSel && (
        <div>
          <h3 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted">Development intensity</h3>
          <div className="flex flex-wrap gap-2">
            <Chip active={devSel.subprofile === "standard"} onClick={() => store.setDevHeavy(false)}>Standard</Chip>
            <Chip active={devSel.subprofile === "heavy"} onClick={() => store.setDevHeavy(true)}>VMs / containers / large builds</Chip>
          </div>
        </div>
      )}

      {has("cpu") && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Minimum processor cores?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Strict filter — only laptops with at least this many cores are shown.</p>
          <div className="flex flex-wrap gap-2">
            {[4, 6, 8, 12, 16].map((c) => (
              <Chip key={c} active={coresHard?.target === c} onClick={() => {
                if (coresHard?.target === c) store.removeRequirements(["cpu-cores"]);
                else upsert({ id: "cpu-cores", kind: "hard", importance: 2, target: c, provenance: { source: "advanced", reason: `CPU must have ≥${c} cores` }, userMust: true });
              }}>{c}+ cores</Chip>
            ))}
          </div>
        </div>
      )}

      {(has("gpu") || has("vram")) && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Minimum graphics memory (VRAM)?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Preference — we&apos;ll flag picks that fall short. &ldquo;Only show&rdquo; makes it strict.</p>
          <div className="flex flex-wrap gap-2">
            {[6, 8, 12, 16].map((v) => {
              const active = vramHard?.target === v || vramTarget?.target === v;
              return (
                <Chip key={v} active={!!active} onClick={() => {
                  if (active) store.removeRequirements(["vram"]);
                  else upsert({ id: "vram", kind: "target", targetClass: "A", importance: 3, target: v, provenance: { source: "advanced", reason: `VRAM preferred ≥${v}GB` }, userMust: false });
                }}>{v} GB</Chip>
              );
            })}
            {(vramTarget || vramHard) && (
              <Chip active={!!vramHard} onClick={() => {
                const v = (vramHard?.target ?? vramTarget?.target ?? 8) as number;
                if (vramHard) upsert({ id: "vram", kind: "target", targetClass: "A", importance: 3, target: v, provenance: { source: "advanced", reason: `VRAM preferred ≥${v}GB` }, userMust: false });
                else upsert({ id: "vram", kind: "hard", importance: 2, target: v, provenance: { source: "advanced", reason: `VRAM must have ≥${v}GB` }, userMust: true });
              }}>Only show</Chip>
            )}
          </div>
          {vramHard && (
            <p className="mt-2 text-xs leading-relaxed text-muted">Strict filter — only matching laptops are shown.</p>
          )}
        </div>
      )}

      {(has("display") || has("display-size")) && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Minimum screen size?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Strict filter — only laptops with at least this screen size are shown.</p>
          <div className="flex flex-wrap gap-2">
            {[13, 14, 15, 16, 17].map((s) => {
              const active = sizeHard?.target === s;
              return (
                <Chip key={s} active={!!active} onClick={() => {
                  // Hard-only: a displaySize target is engine-silent (fully
                  // inert), so no Prefer is offered — a preference here would
                  // change nothing. Clear all kinds first so a legacy target
                  // from a share link can't linger beside the new hard req.
                  store.removeRequirements(["displaySize"]);
                  if (!active) upsert({ id: "displaySize", kind: "hard", importance: 2, target: s, provenance: { source: "advanced", reason: `Display must be ≥${s}"` }, userMust: true });
                }}>{s}&quot;+</Chip>
              );
            })}
          </div>
        </div>
      )}

      {(has("refresh") || has("display")) && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Minimum refresh rate?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Preference — we&apos;ll flag picks that fall short.</p>
          <div className="flex flex-wrap gap-2">
            {[60, 120, 144, 240].map((hz) => {
              const active = refreshHard?.target === hz || refreshTarget?.target === hz;
              return (
                <Chip key={hz} active={!!active} onClick={() => {
                  if (active) store.removeRequirements(["refresh"]);
                  else upsert({ id: "refresh", kind: "target", targetClass: "A", importance: 2, target: hz, provenance: { source: "advanced", reason: `Refresh preferred ≥${hz}Hz` }, userMust: false });
                }}>{hz} Hz</Chip>
              );
            })}
          </div>
        </div>
      )}

      {(has("battery") || has("weight")) && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Minimum battery life?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Preference — we&apos;ll flag picks that fall short.</p>
          <div className="flex flex-wrap gap-2">
            {[6, 8, 10, 12].map((h) => {
              const active = batteryHard?.target === h || batteryTarget?.target === h;
              return (
                <Chip key={h} active={!!active} onClick={() => {
                  if (active) store.removeRequirements(["battery"]);
                  else numTarget("battery", h);
                }}>{h}h</Chip>
              );
            })}
          </div>
        </div>
      )}

      {has("ports") && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Which ports must it have?</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Strict — laptops must have all of these.</p>
          <div className="flex flex-wrap gap-2">
            {PORT_OPTIONS.map((p) => (
              <Chip key={p} active={ports.includes(p)} onClick={() => {
                const next = ports.includes(p) ? ports.filter((x) => x !== p) : [...ports, p];
                store.setPorts(next);
              }}>{p}</Chip>
            ))}
          </div>
        </div>
      )}

      {has("upgrade") && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Upgradeability</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">Strict filter — laptops must allow the upgrades you pick.</p>
          <div className="flex flex-wrap gap-2">
            {(["ram", "storage"] as const).map((k) => {
              const up = req("upgrade");
              const active = typeof up?.target === "string" && (up.target as string).includes(k);
              return (
                <Chip key={k} active={!!active} onClick={() => {
                  const cur = typeof up?.target === "string" ? (up.target as string).split("+").filter(Boolean) : [];
                  const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
                  if (next.length === 0) store.removeRequirements(["upgrade"]);
                  else upsert({ id: "upgrade", kind: "hard", importance: 2, target: next.join("+"), provenance: { source: "advanced", reason: `Upgradeable ${next.join(", ")} required` }, userMust: true });
                }}>{k === "ram" ? "RAM upgradeable" : "Storage expandable"}</Chip>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-1 text-sm font-semibold text-foreground">New or refurbished?</h3>
        <p className="mb-3 text-xs leading-relaxed text-muted">New only is never loosened.</p>
        <div className="flex flex-wrap gap-2">
          <Chip active={!refurbHard} onClick={() => store.setRefurbNewOnly(false)}>Accept refurbished</Chip>
          <Chip active={!!refurbHard} onClick={() => store.setRefurbNewOnly(!refurbHard)}>New only</Chip>
        </div>
      </div>
    </div>
  );
}
