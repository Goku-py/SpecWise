# Fonts

SpecWise is set up for:

- **Signa** — general interface and body text
- **Chalet** — laptop specs, prices, labels and other data details

Both are commercial families. They are **not** available from Google Fonts, and
the font files are not committed to this repository. Add licensed WOFF2 files
here before switching the site to them:

```
public/fonts/
  Signa-Regular.woff2
  Signa-Medium.woff2
  Signa-SemiBold.woff2
  Chalet-Regular.woff2
  Chalet-SemiBold.woff2
```

The CSS already lists `Signa` and `Chalet` first with Figtree / JetBrains Mono
fallbacks. Once the licensed files are present, add `@font-face` rules in
`src/app/globals.css` (or ask the agent to wire them) and remove the fallback.

Do not add a font file unless the licence permits web embedding for this site.
