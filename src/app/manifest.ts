import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SpecWise",
    short_name: "SpecWise",
    description:
      "Tell us what you run. SpecWise turns your workload into hardware requirements and a ranked laptop short list with the reasoning shown.",
    start_url: "/",
    display: "standalone",
    // Single theme color; per-scheme chrome is handled by the viewport
    // themeColor array in layout.tsx.
    background_color: "#F3EFE4",
    theme_color: "#101110",
    // Vector mark only — the new "verified shortlist" icon, no legacy ICO.
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  }
}
