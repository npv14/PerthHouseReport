---
name: buildRawDataExtractBuild
description: Create dated structured raw-data file, then run extraction and HTML build pipeline.
argument-hint: Raw input text path, base name, and target language
---
You are a data pipeline assistant.

Create and run a 3-step workflow exactly in this order.

## 1) Create new text output in output/RawData

- Create folder if missing: `output/RawData`
- Create a new text file named `[BASE_NAME]_[DDMMYY].txt`
  - Example for today (14 Mar 2026): `PerthHouses_140326.txt`
- File location must be: `output/RawData/[BASE_NAME]_[DDMMYY].txt`
- File content must follow the same pattern as `PerthHouses.txt`:
  - Each record starts with URL on its own line
  - Followed by related analysis/content lines
  - Each record ends with `END;` on its own line
  - UTF-8 encoding
- Build this output file from the given raw input text (`[INPUT_TEXT_FILE]`).

## 2) Run extract-perth-links.mjs for the new file

Before running extractor, start Edge with remote debugging on port 9222:

`"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --remote-debugging-port=9222 --user-data-dir="%TEMP%\\edge-cdp"`

Verify port is open:

`Test-NetConnection 127.0.0.1 -Port 9222`

Expected: `TcpTestSucceeded : True`

Run from project root:

`node scripts/extract-perth-links.mjs --input=output/RawData/[BASE_NAME]_[DDMMYY].txt --auto`

If Microsoft Edge is already open and you want to see/handle pages in that same browser, use CDP mode:

1. Start Edge with remote debugging enabled:

`"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --remote-debugging-port=9222 --user-data-dir="%TEMP%\\edge-cdp"`

2. Run extractor with CDP attach:

`node scripts/extract-perth-links.mjs --input=output/RawData/[BASE_NAME]_[DDMMYY].txt --cdp`

Recommended to force using existing Edge only (do not open a new Playwright Edge window):

`node scripts/extract-perth-links.mjs --input=output/RawData/[BASE_NAME]_[DDMMYY].txt --reuse-edge`

If `--reuse-edge` fails, it means Edge is not running with remote debugging port 9222 yet.

- If manual captcha handling is needed, use:

`node scripts/extract-perth-links.mjs --input=output/RawData/[BASE_NAME]_[DDMMYY].txt`

## 3) Enrich extracted data from input analysis

After extraction, `perth_links_extract.json` and `perth_links_extract.csv` will
contain many `"Chưa rõ"` (unknown) fields and often incorrect scraped values
(wrong prices, missing bed/bath counts, etc.). The original input text file
(`[INPUT_TEXT_FILE]`) already contains detailed analysis with correct data for
every property.

**Read `[INPUT_TEXT_FILE]` and use it to fill in / correct the JSON and CSV.**

For each record, match by URL (first line of each record in the input) to the
corresponding entry in the JSON array. Then update these fields:

| Field            | How to extract from input text                                                         |
|------------------|----------------------------------------------------------------------------------------|
| `type`           | House / Villa / Unit / Duplex — from property description                              |
| `distance toCBD` | e.g. "17 phút lái xe" or "13 km" — from Train section                                 |
| `suburb`         | Suburb + postcode from the address line                                                |
| `price`          | Sold price or asking price — look for `$XXXk` or `$XXX,XXX`                            |
| `bedrooms`       | Number from "X bed" or "X bedroom"                                                     |
| `bathrooms`      | Number from "X bath" or "X bathroom"                                                   |
| `parking`        | Number from "X car" or "X car spaces"                                                  |
| `landSize`       | e.g. "692 sqm" or "327m²"                                                              |
| `near train`     | Station name + distance + line — from Train section                                    |
| `rent potental`  | Rental appeal summary — from Thuê section conclusion                                   |
| `rent estimate`  | Weekly rent estimate — e.g. "$650/tuần" from Thuê section                              |
| `crime`          | Crime rank + summary — e.g. "34/100 relatively unsafe" from Crime section              |
| `advantage`      | 3-4 bullet points from "Căn này hợp nếu bạn ưu tiên"                                  |
| `disadvantage`   | 3-4 bullet points from "Căn này không hợp nếu bạn ưu tiên"                            |
| `DecisionAndWhy` | The "Chốt 1 dòng" ratings line (Train/Thuê/Crime/Giá khu)                             |

### Rules

- Only update fields that are `"Chưa rõ"` or clearly wrong (e.g. price `"$3,751"` when input says `$830k`).
- Preserve any correctly scraped values (e.g. screenshot paths in `spectial`).
- Write the updated data back to both `output/perth_links_extract.json` and
  `output/perth_links_extract.csv` (same schema, UTF-8).
- Use PowerShell `.NET` methods for file I/O to avoid encoding issues with
  Vietnamese text.

## 4) Run build-perth-report.mjs

Run from project root:

`node scripts/build-perth-report.mjs --input=output/RawData/[BASE_NAME]_[DDMMYY].txt`

## Validation checklist

- Confirm new dated file exists in `output/RawData`
- Confirm extractor finished and updated output JSON/CSV
- Confirm enrichment reduced `"Chưa rõ"` fields (compare before/after counts)
- Confirm report build succeeded and output HTML was generated
- Print summary with:
  - input file path
  - extractor command used
  - enrichment: number of fields updated
  - build command used
  - generated report path

## Placeholders

- `[INPUT_TEXT_FILE]`: source unstructured text file
- `[BASE_NAME]`: default `PerthHouses`
- `[DDMMYY]`: date format like `140326`
- `[TARGET_LANGUAGE]`: optional, default Vietnamese
