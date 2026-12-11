import { describe, expect, it } from "vitest"
import { osFamily } from "@/lib/os-family"
describe("operating system family normalization", () => {
  it.each([
    ["Windows", "windows"], ["Windows 11 Home", "windows"], ["Windows 11 Pro", "windows"],
    ["Windows 11 Home Single Language", "windows"], ["macOS", "macos"], ["Mac OS X", "macos"],
    ["Ubuntu Linux LTS", "linux"], ["Ubuntu", "linux"], ["Chrome OS", "chromeos"],
    ["No OS", "no os"], ["Unknown", "unknown"],
  ])("normalizes %s to %s", (input, expected) => expect(osFamily(input)).toBe(expected))
  it("keeps incompatible families distinct", () => {
    expect(osFamily("Windows 11")).not.toBe(osFamily("macOS"))
    expect(osFamily("ChromeOS")).not.toBe(osFamily("Linux"))
  })
})
