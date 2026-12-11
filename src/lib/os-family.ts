/** Normalize catalog OS labels without inventing compatibility between families. */
export function osFamily(value: string): string {
  const os = value.trim().toLowerCase().replace(/\s+/g, " ")
  if (/^(?:windows\b|win\s*\d)/.test(os)) return "windows"
  if (/^(?:macos\b|mac os\b|os x\b|darwin\b)/.test(os)) return "macos"
  if (/^(?:chrome\s*os\b|chromium\s*os\b)/.test(os)) return "chromeos"
  if (/\blinux\b/.test(os) || /^(?:ubuntu|debian|fedora|mint|arch|pop!_os|opensuse)\b/.test(os)) return "linux"
  return os
}
