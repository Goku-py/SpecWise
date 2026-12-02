"""Merge an ingest CSV into data/laptops.json without duplicating rows.

Usage: python scripts/merge-catalog-csv.py data/catalog-batch-002.csv
The CSV is expected to follow docs/catalog-csv-prompt.md. Rows with no price
are imported with price=null; the seed skips regional pricing for those rows.
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "laptops.json"


def as_bool(value: str | None) -> bool:
    return (value or "").strip().lower() == "true"


def as_number(value: str | None) -> int | float | None:
    raw = (value or "").strip()
    if not raw:
        return None
    match = re.search(r"-?\d+(?:\.\d+)?", raw)
    if not match:
        return None
    number = float(match.group())
    return int(number) if number.is_integer() else number


def as_text(value: str | None) -> str | None:
    raw = (value or "").strip()
    return raw or None


def as_list(value: str | None) -> list[str]:
    return [part.strip().lower() for part in (value or "").split("|") if part.strip()]


def storage_type(row: dict[str, str], variant: str) -> str:
    raw = (row.get("storage_type") or "").strip()
    if raw:
        return raw
    # UFS is flash storage; the catalog exposes SSD/HDD. Keep the detail honest.
    if "UFS" in variant.upper():
        return "SSD"
    return "SSD"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/merge-catalog-csv.py <batch.csv>")
    csv_path = Path(sys.argv[1])
    rows = list(csv.DictReader(csv_path.read_text(encoding="utf-8-sig").splitlines()))
    current = json.loads(DATA.read_text(encoding="utf-8"))
    by_key = {(x["brand"], x["model"], x.get("variant") or ""): x for x in current}
    added = 0
    skipped = 0

    for row in rows:
        brand = (row.get("brand") or "").strip()
        model = (row.get("model") or "").strip()
        if brand and model.lower().startswith(brand.lower() + " "):
            model = model[len(brand) + 1:].strip()
        variant = (row.get("variant") or "").strip()
        key = (brand, model, variant)
        if not key[0] or not key[1] or key in by_key:
            skipped += 1
            continue
        notes = as_text(row.get("notes"))
        stype = storage_type(row, variant)
        if not (row.get("storage_type") or "").strip() and "UFS" in variant.upper():
            notes = f"{notes} UFS flash storage." if notes else "UFS flash storage."
        entry = {
            "brand": key[0],
            "model": key[1],
            "variant": variant or None,
            "price": None,
            "currency": "USD",
            "region": "US",
            "os": (row.get("os") or "").strip(),
            "cpuBrand": (row.get("cpu_brand") or "").strip(),
            "cpuFamily": (row.get("cpu_family") or "").strip(),
            "cpuGeneration": as_text(row.get("cpu_generation")),
            "cpuCores": as_number(row.get("cpu_cores")),
            "gpuType": (row.get("gpu_type") or "integrated").strip(),
            "gpuModel": as_text(row.get("gpu_model")),
            "gpuVRAM": as_number(row.get("gpu_vram_gb")),
            "ramAmount": as_number(row.get("ram_gb")),
            "ramType": as_text(row.get("ram_type")),
            "ramUpgradeable": as_bool(row.get("ram_upgradeable")),
            "storageAmount": as_number(row.get("storage_gb")),
            "storageType": stype,
            "storageExpandable": as_bool(row.get("storage_expandable")),
            "displaySize": as_number(row.get("display_size_in")),
            "displayResolution": as_text(row.get("display_resolution")),
            "displayRefreshRate": as_number(row.get("display_refresh_hz")) or 60,
            "displayPanelType": as_text(row.get("display_panel_type")),
            "displayBrightness": as_number(row.get("display_brightness_nits")),
            "displayColorGamut": as_text(row.get("display_color_gamut")),
            "displayTouch": as_bool(row.get("display_touch")),
            "batteryCapacity": as_number(row.get("battery_wh")),
            "batteryLife": as_number(row.get("battery_life_h")),
            "weight": as_number(row.get("weight_kg")),
            "buildMaterial": as_text(row.get("build_material")),
            "webcamQuality": as_text(row.get("webcam")),
            "ports": as_list(row.get("ports")),
            "wireless": as_text(row.get("wireless")),
            "securityFeatures": as_list(row.get("security_features")),
            "keyboardBacklit": as_bool(row.get("keyboard_backlit")),
            "isTouchscreen": as_bool(row.get("is_touchscreen")),
            "isRefurbished": as_bool(row.get("is_refurbished")),
            "isPopular": as_bool(row.get("is_popular")),
            "imageUrl": as_text(row.get("image_url")),
            "reviewScore": as_number(row.get("review_score")),
            "notes": notes,
            "_source": "catalog-csv",
            "_officialProductUrl": as_text(row.get("official_product_url")),
            "_releaseYear": as_number(row.get("release_year")),
        }
        current.append(entry)
        by_key[key] = entry
        added += 1

    DATA.write_text(json.dumps(current, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"rows={len(rows)} added={added} skipped={skipped} total={len(current)}")


if __name__ == "__main__":
    main()
