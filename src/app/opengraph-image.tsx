import { ImageResponse } from "next/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "SpecWise — buy the laptop your work actually needs"

// Static card: inline styles only, no external fonts or images, no fetches.
// Paper + ink + ultramarine, matching the SpecWise identity.
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F3EFE4",
          color: "#15140F",
          padding: "64px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                position: "relative",
                display: "flex",
                width: 38,
                height: 38,
                background: "#1B35D6",
                borderRadius: 4,
              }}
            >
              <div style={{ position: "absolute", top: 8, left: 7, width: 24, height: 3, background: "#F3EFE4" }} />
              <div style={{ position: "absolute", top: 16, left: 7, width: 16, height: 3, background: "#F3EFE4" }} />
              <div
                style={{
                  position: "absolute",
                  left: 20,
                  top: 20,
                  width: 11,
                  height: 6,
                  borderLeft: "3px solid #D9F26A",
                  borderBottom: "3px solid #D9F26A",
                  transform: "rotate(-45deg)",
                }}
              />
            </div>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 600, letterSpacing: "-0.02em" }}>SpecWise</div>
            <div
              style={{
                display: "flex",
                fontSize: 14,
                letterSpacing: "0.18em",
                fontFamily: "monospace",
                color: "#5C574B",
                marginLeft: 8,
              }}
            >
              LAPTOP RECOMMENDATIONS
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 14,
              letterSpacing: "0.16em",
              fontFamily: "monospace",
              color: "#1B35D6",
            }}
          >
            2026 EDITION
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 96, height: 3, background: "#1B35D6", marginBottom: 30 }} />
          <div
            style={{
              display: "flex",
              maxWidth: 980,
              fontSize: 84,
              fontWeight: 600,
              lineHeight: 0.98,
              letterSpacing: "-0.03em",
            }}
          >
            Buy the laptop your work actually needs.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #D7D0BE",
            paddingTop: 20,
            fontFamily: "monospace",
            fontSize: 18,
            letterSpacing: "0.06em",
            color: "#5C574B",
          }}
        >
          <div style={{ display: "flex" }}>WORKLOAD → REQUIREMENTS → RANKED SHORT LIST</div>
          <div style={{ display: "flex", color: "#1B35D6" }}>NO PAID PLACEMENT</div>
        </div>
      </div>
    ),
    { ...size },
  )
}
