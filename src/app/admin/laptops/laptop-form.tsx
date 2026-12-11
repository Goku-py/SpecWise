"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef } from "react"
import { LAPTOP_FIELDS, LAPTOP_INTEGER_FIELDS, type LaptopFieldDef } from "@/lib/laptop-fields"
import { createLaptopAction, updateLaptopAction } from "@/app/admin/actions"
import { buttonVariants } from "@/components/ui/button"

interface LaptopFormProps { mode: "create" | "edit"; id?: string; initialValues?: Record<string, string> }

const GROUPS = [
  { title: "Identity & condition", description: "How people recognize this exact configuration.", fields: ["brand", "model", "variant", "os", "isRefurbished"] },
  { title: "Processor & graphics", description: "Use verified specifications from the manufacturer.", fields: ["cpuBrand", "cpuFamily", "cpuCores", "gpuType", "gpuModel"] },
  { title: "Memory & storage", description: "Capacities are in GB. Keep upgrade options accurate.", fields: ["ramAmount", "ramType", "ramUpgradeable", "storageAmount", "storageType", "storageExpandable"] },
  { title: "Display", description: "Screen size, quality and touch support.", fields: ["displaySize", "displayResolution", "displayRefreshRate", "displayTouch", "isTouchscreen"] },
  { title: "Portability & build", description: "Weight is in kg; battery life is in hours.", fields: ["weight", "batteryLife", "buildMaterial"] },
  { title: "Connections & everyday features", description: "Ports, wireless connectivity and useful extras.", fields: ["ports", "wireless", "securityFeatures", "webcamQuality", "keyboardBacklit"] },
  { title: "Presentation & notes", description: "Give visitors accurate context and clearly sourced imagery.", fields: ["imageUrl", "reviewScore", "isPopular", "notes"] },
] as const

function FieldControl({ field, initialValue }: { field: LaptopFieldDef; initialValue: string }) {
  const id = "laptop-" + field.name
  const common = "min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  const props = { id, name: field.name, required: field.required, "aria-describedby": field.help ? id + "-help" : undefined }
  if (field.type === "boolean") return <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm"><input {...props} type="checkbox" defaultChecked={initialValue === "true"} className="size-5 shrink-0 accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /><span>{field.label}</span></label>
  if (field.type === "select") return <select {...props} defaultValue={initialValue} className={common}><option value="">Select an option</option>{field.options?.map(option => <option key={option} value={option}>{option}</option>)}</select>
  if (field.name === "notes") return <textarea {...props} defaultValue={initialValue} rows={4} className={common} />
  return <input {...props} type={field.type === "number" ? "number" : field.name === "imageUrl" ? "url" : "text"} step={field.type === "number" ? (LAPTOP_INTEGER_FIELDS.includes(field.name) ? 1 : "any") : undefined} min={field.type === "number" ? 0 : undefined} max={field.name === "reviewScore" ? 10 : undefined} defaultValue={initialValue} placeholder={field.placeholder} className={common} />
}

export function LaptopForm({ mode, id, initialValues = {} }: LaptopFormProps) {
  const action = mode === "edit" ? updateLaptopAction.bind(null, id ?? "") : createLaptopAction
  const [state, formAction, pending] = useActionState(action, null)
  const errorRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (state?.error) errorRef.current?.focus() }, [state])
  return (
    <form action={formAction} className="space-y-6" aria-busy={pending}>
      {state?.error && <div ref={errorRef} role="alert" tabIndex={-1} className="rounded-2xl border border-accent-danger/40 bg-card p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-danger"><h2 className="text-lg font-semibold text-accent-danger">Check the laptop details</h2><p className="mt-2 text-sm leading-relaxed">{state.error}</p></div>}
      <p className="text-sm text-muted">Fields marked <span aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required. Leave unknown optional values empty.</p>
      {GROUPS.map((group, index) => <fieldset key={group.title} disabled={pending} className="min-w-0 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <legend className="px-2 text-xl font-semibold">{group.title}</legend>
        <p className="mb-6 text-sm leading-relaxed text-muted">{group.description}</p>
        <div className="grid items-start gap-x-6 gap-y-5 sm:grid-cols-2">
          {group.fields.map(name => {
            const field = LAPTOP_FIELDS.find(item => item.name === name)!
            return <div key={name} className={"min-w-0 " + (name === "notes" || name === "imageUrl" ? "sm:col-span-2" : "")}>
              {field.type !== "boolean" && <label htmlFor={"laptop-" + name} className="mb-2 block text-sm font-medium">{field.label}{field.required && <span aria-hidden="true" className="ml-1 text-accent-danger">*</span>}</label>}
              <FieldControl field={field} initialValue={initialValues[name] ?? (field.type === "boolean" ? "false" : "")} />
              {field.help && <p id={"laptop-" + name + "-help"} className="mt-2 text-sm leading-relaxed text-muted">{field.help}</p>}
            </div>
          })}
        </div>
        <p className="sr-only">Section {index + 1} of {GROUPS.length}</p>
      </fieldset>)}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur-sm">
        <button type="submit" disabled={pending} className={buttonVariants({ size: "lg" })}>{pending ? "Saving…" : mode === "edit" ? "Save changes" : "Create laptop"}</button>
        <Link href="/admin" className={buttonVariants({ variant: "outline", size: "lg" })}>Cancel</Link>
        <p role="status" className="text-sm text-muted">{pending ? "Saving your catalog changes…" : "Changes are saved when you submit."}</p>
      </div>
    </form>
  )
}
