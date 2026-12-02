# Prompt: SpecWise verified laptop catalog (CSV, 200+ rows)

Copy everything below into ChatGPT. It asks for cited, manufacturer-sourced specs
and licensed image URLs. It deliberately does **not** ask for every laptop ever
made, because that is unbounded and produces fabricated rows. The practical
scope is current models (2023–2026) across the listed brands.

---

You are a hardware catalog researcher building a verified laptop dataset for SpecWise, a laptop recommendation site. Accuracy is more important than volume. Do not invent, infer, or copy a specification from a different configuration. Every row must be traceable to a source.

## Objective

Produce a CSV of **at least 200 verified laptop configurations**, covering **at least 100 distinct model families**, released or still sold between 2023 and 2026, across these brands:

Apple, Dell, HP, Lenovo, ASUS, Acer, MSI, Razer, Samsung, Microsoft.

"All laptops on the internet" is not a real scope: it includes discontinued, regional, and unverifiable models and would force hallucination. Treat "all" as: every current consumer, business, gaming, and creator line from the brands above that you can verify from an official manufacturer source. If you cannot reach 200 verified rows, return the rows you can verify and state the exact shortfall.

## Source policy

Use sources in this order:

1. The manufacturer's official product/specification page for the exact model and configuration.
2. The manufacturer's official press kit, media kit, or support/spec PDF.
3. An official manufacturer product feed/API.
4. A reputable citable specification database only when the manufacturer page is unavailable.

Do not scrape Amazon, Flipkart, Best Buy, or other retailer pages. Do not use retailer image URLs unless an affiliate programme explicitly licenses them and you record that basis. Do not use search-result thumbnails as image URLs.

Every row must include `official_product_url`. If no official page can be found, leave the row out and list the model under `omitted_models` in the summary.

## Output

Return **one UTF-8 CSV** in a single code block. If the response would be truncated, stop at a complete row, end the CSV, and continue in the next message with the same header and `batch_id` incremented. Never leave a partial row.

Use a header row. Quote every field. Use `|` inside a field for arrays. Use lowercase `true`/`false`. Use a dot decimal separator. Leave unknown values blank.

### Columns, in this exact order

1. `batch_id`
2. `brand`
3. `model_family` — the marketed family, e.g. `MacBook Air`, `XPS 13`, `ROG Zephyrus G14`
4. `model` — the marketed model/generation, e.g. `MacBook Air M4`, `XPS 13 9350`
5. `variant` — the configuration label, e.g. `13-inch 16GB/512GB`
6. `release_year`
7. `os`
8. `cpu_brand`
9. `cpu_family`
10. `cpu_generation`
11. `cpu_cores`
12. `cpu_benchmark` — optional, with benchmark name and score
13. `gpu_type` — `integrated` or `dedicated`
14. `gpu_model`
15. `gpu_vram_gb`
16. `ram_gb`
17. `ram_type`
18. `ram_upgradeable` — `true`/`false`
19. `storage_gb`
20. `storage_type` — `SSD` or `HDD`
21. `storage_expandable` — `true`/`false`
22. `display_size_in`
23. `display_resolution` — e.g. `2560x1664`
24. `display_refresh_hz`
25. `display_panel_type`
26. `display_brightness_nits`
27. `display_color_gamut`
28. `display_touch` — `true`/`false`
29. `battery_wh`
30. `battery_life_h` — manufacturer claim
31. `weight_kg`
32. `build_material`
33. `webcam`
34. `ports` — pipe-separated lowercase names: `usb-c|usb-a|hdmi|displayport|sd-card|ethernet|headphone`
35. `wireless`
36. `security_features` — pipe-separated
37. `keyboard_backlit` — `true`/`false`
38. `is_touchscreen` — `true`/`false`
39. `is_refurbished` — `false` for new models
40. `is_popular` — `true` only if a cited source calls it a flagship/best-seller
41. `review_score` — 0–10 only with a cited source; otherwise blank
42. `notes` — one short factual sentence, no marketing copy
43. `official_product_url`
44. `image_url` — direct `https://` image on the manufacturer's own CDN, or blank
45. `image_source_page`
46. `image_license` — e.g. `manufacturer press kit`, `CC BY-SA 4.0`, `public domain`, `unknown`
47. `image_credit`
48. `image_use_status` — `approved`, `review`, or `rejected`
49. `price_usd_msrp` — official launch/MSRP only
50. `price_source_url`
51. `region_availability` — pipe-separated region codes, e.g. `US|GB|DE`
52. `source_type` — `official-product-page`, `official-press-kit`, `official-feed`, or `spec-database`
53. `verified_date` — `YYYY-MM-DD`
54. `confidence` — `high`, `medium`, or `low`
55. `missing_fields` — pipe-separated column names
56. `notes_on_discrepancies`

## Matching rules

- One row per exact configuration. Do not merge 16GB and 32GB into one row.
- `brand` + `model` + `variant` must be unique.
- Do not substitute a different screen size, memory, generation, GPU, or chassis.
- Use the marketed model name; keep the generation in `model`, not only in `variant`.
- RAM and storage are configured values, not maximum supported values.
- `cpu_family` is the marketed processor name, e.g. `Core Ultra 7 155H`, `Ryzen 9 8945HS`, `Apple M4 Pro`.
- Do not reuse an image from another variant unless the image genuinely depicts that family and you mark `image_use_status=review`.
- `ports` must describe physical ports, not capabilities.

## Image rules

- `image_url` must be a direct image file on an official manufacturer host. No retailer hosts, no search thumbnails, no hotlink-shortener URLs.
- Only mark `approved` when the image is explicitly published for press/editorial use, is CC-licensed, or is public domain. State the basis in `image_license`.
- If the manufacturer page shows the image but does not state reuse rights, mark `review`.
- If the only image is from Amazon, Flipkart, or another retailer, leave `image_url` blank and explain in `notes_on_discrepancies`.
- Do not invent image URLs. A 404 is worse than blank.

## Before the CSV

Return a short coverage table by brand:

- model families found
- configurations verified
- configurations omitted
- main reason for omission

Then return the CSV.

## After the CSV

Return a validation summary:

- total rows and unique `brand|model|variant` keys
- unique model families
- rows per brand
- rows with blank required fields (`brand`, `model`, `os`, `cpu_brand`, `cpu_family`, `ram_gb`, `storage_gb`, `storage_type`, `display_size_in`)
- rows with blank `image_url`
- rows whose `image_use_status` is not `approved`
- rows whose `official_product_url` is missing
- shortfall against the 200-row target, if any

## Hard stops

- Do not invent a model, SKU, specification, price, review score, or image URL.
- Do not use retailer scraping.
- Do not claim “all laptops on the internet”.
- Do not pad the row count with RAM/storage variants of one model. At least 100 distinct model families are required.
