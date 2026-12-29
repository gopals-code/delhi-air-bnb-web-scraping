import {
  GeneratedFile,
  LicenseType,
  ScraperConfig,
  VIDEO_TUTORIAL_URL,
} from '../types/scraper';
import { computeDatasetStats, parseCsv } from './csvParser';

export function escapePythonString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

export function normalizeBaseFilename(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/\.(csv|json)$/i, '').replace(/[\\/:*?"<>|]/g, '_');
  return cleaned || fallback;
}

export function normalizeScriptFilename(raw: string): string {
  const cleaned = raw.trim().replace(/[\\/:*?"<>|]/g, '_');
  if (!cleaned) return 'webscr.py';
  return cleaned.endsWith('.py') ? cleaned : `${cleaned}.py`;
}

export function extractOrigin(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return 'https://www.airbnb.co.in';
  }
}

export function countBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function countLines(text: string): number {
  if (!text) return 0;
  return text.split('\n').length;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 10 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`;
}

function makeFile(
  path: string,
  language: GeneratedFile['language'],
  content: string,
  summary: string
): GeneratedFile {
  const normalized = content.endsWith('\n') ? content : `${content}\n`;
  return {
    path,
    language,
    content: normalized,
    bytes: countBytes(normalized),
    lines: countLines(normalized.slice(0, -1)),
    summary,
  };
}

/** Exact unmodified script uploaded by the user (webscr_e4966450.py). */
export function generateUploadedScript(): string {
  return `import requests
from bs4 import BeautifulSoup
import pandas as pd
import json

BASE_URL = "https://www.airbnb.co.in/s/New-Delhi--India/homes"
HEADERS = {"User-Agent": "Mozilla/5.0"}


def get_results(url):
    response = requests.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "lxml")

    state_script = soup.find("script", attrs={"data-deferred-state-0": True})
    if state_script is None:
        raise RuntimeError("Airbnb listing data was not found in the response")

    state = json.loads(state_script.string)
    return state["niobeClientData"][0][1]["data"]["presentation"]["staysSearch"]["results"]


name_list = []
price_list = []
reviews_list = []
desc_list = []

results = get_results(BASE_URL)
page_cursors = results["paginationInfo"]["pageCursors"]

for cursor in page_cursors:
    page_results = get_results(
        BASE_URL if cursor == page_cursors[0]
        else requests.Request("GET", BASE_URL, params={"cursor": cursor}).prepare().url
    )

    for listing in page_results["searchResults"]:
        name_list.append(listing.get("title", ""))
        price_list.append(
            listing.get("structuredDisplayPrice", {})
            .get("primaryLine", {})
            .get("price", "")
        )
        reviews_list.append(listing.get("avgRatingLocalized", ""))
        desc_list.append(listing.get("subtitle", ""))

df = pd.DataFrame(
    {
        "Name": name_list,
        "Prices": price_list,
        "Stars and reviews": reviews_list,
        "Description": desc_list,
    }
)
print(df)
df.to_csv("airbnb_delhi.csv", index=False)
`;
}

/** Exact unmodified baseline script from the WsCube Tech tutorial video. */
export function generateOriginalVideoScript(): string {
  return `import requests
from bs4 import BeautifulSoup
import pandas as pd

name_list = []
price_list = []
reviews_list = []
desc_list = []

url = "https://www.airbnb.co.in/s/New-Delhi--India/homes?place_id=ChIJLbZ-NFv9DDkRzk0gTkm3wlI&refinement_paths%5B%5D=%2Fhomes"
r = requests.get(url)
# print (r)
soup = BeautifulSoup(r.text, "lxml")

try:
    while True:
        name = soup.find_all("div",{"class":"t1jojoys dir dir-ltr"})
        for i in name:
            n = i.text
            name_list.append(n)

        price = soup.find_all("div",{"class":"_1jo4hgw"})
        for i in price:
            n = i.text
            price_list.append(n)

        reviews = soup.find_all("span",{"class":"t5eq1io r4a59j5 dir dir-ltr"})
        for i in reviews:
            n = i.text
            reviews_list.append(n)

        desc = soup.find_all("div", {"class":"n1v28t5c s1cjsi4j dir dir-ltr"})
        for i in desc:
            n = i.text
            desc_list.append(n)

        np = soup.find("a",{"aria-label":"Next"}).get("href")
        cnp = "https://www.airbnb.co.in"+np
        # print (cnp)

        url = cnp
        r = requests.get(url)
        soup = BeautifulSoup(r.text, "lxml")
except:
    pass

df = pd.DataFrame({"Name":name_list,"Prices":price_list,"Stars and reviews":reviews_list,"Description":desc_list})
print (df)
df.to_csv("airbnb_delhi.csv")
`;
}

export function generateSelectorsJson(config: ScraperConfig): string {
  const payload = {
    name: {
      tag: config.selectors.name.tag.trim(),
      attr: config.selectors.name.attr,
      value: config.selectors.name.value.trim(),
      column: config.selectors.name.columnName,
    },
    price: {
      tag: config.selectors.price.tag.trim(),
      attr: config.selectors.price.attr,
      value: config.selectors.price.value.trim(),
      column: config.selectors.price.columnName,
    },
    reviews: {
      tag: config.selectors.reviews.tag.trim(),
      attr: config.selectors.reviews.attr,
      value: config.selectors.reviews.value.trim(),
      column: config.selectors.reviews.columnName,
    },
    description: {
      tag: config.selectors.description.tag.trim(),
      attr: config.selectors.description.attr,
      value: config.selectors.description.value.trim(),
      column: config.selectors.description.columnName,
    },
    next_page: {
      tag: config.selectors.nextPage.tag.trim(),
      attr: config.selectors.nextPage.attr,
      value: config.selectors.nextPage.value.trim(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function generateExtractionConfigJson(config: ScraperConfig): string {
  return JSON.stringify(
    {
      script_attr: config.jsonConfig.scriptAttr.trim(),
      results_path: config.jsonConfig.resultsPath.trim(),
      cursors_path: config.jsonConfig.cursorsPath.trim(),
      items_key: config.jsonConfig.itemsKey.trim(),
      fields: {
        title: config.jsonConfig.titleKey.trim(),
        price_path: config.jsonConfig.pricePath.trim(),
        reviews: config.jsonConfig.reviewsKey.trim(),
        description: config.jsonConfig.descriptionKey.trim(),
      },
    },
    null,
    2
  );
}

function buildExportLines(config: ScraperConfig): string[] {
  const csvEncoding = config.utf8Bom ? 'utf-8-sig' : 'utf-8';
  const indexArg = config.dropIndex ? 'False' : 'True';
  const exportCsv = config.exportFormat === 'csv' || config.exportFormat === 'both';
  const exportJson = config.exportFormat === 'json' || config.exportFormat === 'both';

  const lines: string[] = [];
  if (exportCsv) {
    lines.push(
      `        csv_path = f"{output_base}.csv"`,
      `        df.to_csv(csv_path, index=${indexArg}, encoding="${csvEncoding}")`,
      `        print(f"Saved CSV dataset to {csv_path}")`
    );
  }
  if (exportJson) {
    lines.push(
      `        json_path = f"{output_base}.json"`,
      `        records = df.to_dict(orient="records")`,
      `        with open(json_path, "w", encoding="utf-8") as fh:`,
      `            json.dump(records, fh, indent=2, ensure_ascii=False)`,
      `        print(f"Saved JSON dataset to {json_path}")`
    );
  }
  return lines;
}

export function generateDeferredJsonScraper(config: ScraperConfig): string {
  const outputBase = normalizeBaseFilename(config.outputFilename, 'airbnb_delhi');
  const maxPagesExpr = config.unlimitedPages
    ? 'None'
    : String(Math.max(1, Math.round(config.maxPages)));
  const delayVal = Number(config.requestDelaySeconds.toFixed(1));
  const timeoutVal = Math.max(5, Math.round(config.requestTimeoutSeconds));
  const headersBlock = config.includeUserAgent
    ? `HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-IN,en;q=0.9",
}`
    : `HEADERS = {}`;

  const exportLines = buildExportLines(config);

  return `"""GitHub-ready Airbnb listings scraper using embedded deferred-state JSON.

Upgraded from the uploaded webscr.py script with reusable sessions, cursor
pagination (without double-fetching page 1), nested price fallbacks, optional
row deduplication, embedded-newline cleanup, and UTF-8 Excel-safe exports.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path
from typing import Any

import pandas as pd
import requests
from bs4 import BeautifulSoup

DEFAULT_URL = "${escapePythonString(config.targetUrl.trim())}"
DEFAULT_OUTPUT = "${escapePythonString(outputBase)}"
DEFAULT_MAX_PAGES = ${maxPagesExpr}
DEFAULT_DELAY_SECONDS = ${delayVal}
REQUEST_TIMEOUT_SECONDS = ${timeoutVal}
DEDUPLICATE_DEFAULT = ${config.deduplicateRows ? 'True' : 'False'}
CLEAN_WHITESPACE_DEFAULT = ${config.cleanWhitespace ? 'True' : 'False'}
CONFIG_PATH = Path(__file__).with_name("extraction_config.json")

${headersBlock}


def load_extraction_config(path: Path = CONFIG_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def get_nested(obj: Any, dotted_path: str, default: Any = None) -> Any:
    """Safely follow dotted dict/list paths such as 'niobeClientData.0.1.data'."""
    current = obj
    for part in dotted_path.split("."):
        if isinstance(current, dict) and part in current:
            current = current[part]
        elif isinstance(current, list) and part.isdigit():
            idx = int(part)
            if 0 <= idx < len(current):
                current = current[idx]
            else:
                return default
        else:
            return default
    return current


def clean_text(value: Any, normalize_whitespace: bool) -> str:
    if value is None:
        return ""
    text = str(value)
    if normalize_whitespace:
        # Removes embedded newlines inside CSV fields (e.g. multi-line Airbnb subtitles)
        return re.sub(r"\\s+", " ", text).strip()
    return text


def extract_price(listing: dict[str, Any], price_path: str) -> str:
    primary = get_nested(listing, price_path, "")
    if primary:
        return str(primary)
    discounted = get_nested(
        listing,
        "structuredDisplayPrice.primaryLine.discountedPrice",
        "",
    )
    if discounted:
        return str(discounted)
    return ""


def get_results(
    session: requests.Session,
    url: str,
    script_attr: str,
    results_path: str,
    params: dict[str, str] | None = None,
) -> dict[str, Any]:
    response = session.get(url, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "lxml")

    state_script = soup.find("script", attrs={script_attr: True})
    if state_script is None or not state_script.string:
        raise RuntimeError(
            f"Embedded state script ({script_attr}) was not found in the response."
        )

    state = json.loads(state_script.string)
    results = get_nested(state, results_path)
    if not isinstance(results, dict):
        raise RuntimeError(
            f"Expected results dictionary at '{results_path}' inside {script_attr}."
        )
    return results


def parse_page_listings(
    page_results: dict[str, Any],
    ext_cfg: dict[str, Any],
    normalize_whitespace: bool,
) -> list[dict[str, str]]:
    fields = ext_cfg["fields"]
    rows: list[dict[str, str]] = []
    for listing in page_results.get(ext_cfg["items_key"], []) or []:
        rows.append(
            {
                "Name": clean_text(listing.get(fields["title"], ""), normalize_whitespace),
                "Prices": clean_text(
                    extract_price(listing, fields["price_path"]),
                    normalize_whitespace,
                ),
                "Stars and reviews": clean_text(
                    listing.get(fields["reviews"], ""),
                    normalize_whitespace,
                ),
                "Description": clean_text(
                    listing.get(fields["description"], ""),
                    normalize_whitespace,
                ),
            }
        )
    return rows


def scrape_airbnb(
    start_url: str,
    ext_cfg: dict[str, Any],
    max_pages: int | None = DEFAULT_MAX_PAGES,
    delay_seconds: float = DEFAULT_DELAY_SECONDS,
    deduplicate: bool = DEDUPLICATE_DEFAULT,
    normalize_whitespace: bool = CLEAN_WHITESPACE_DEFAULT,
) -> pd.DataFrame:
    session = requests.Session()
    session.headers.update(HEADERS)

    print(f"Fetching page 1: {start_url}")
    first_results = get_results(
        session,
        start_url,
        ext_cfg["script_attr"],
        ext_cfg["results_path"],
    )

    page_cursors = get_nested(first_results, ext_cfg["cursors_path"], []) or []
    if max_pages is not None:
        page_cursors = page_cursors[:max_pages]

    collected: list[dict[str, str]] = parse_page_listings(
        first_results, ext_cfg, normalize_whitespace
    )

    for page_num, cursor in enumerate(page_cursors[1:], start=2):
        if delay_seconds > 0:
            time.sleep(delay_seconds)
        print(f"Fetching page {page_num} via cursor...")
        try:
            page_results = get_results(
                session,
                start_url,
                ext_cfg["script_attr"],
                ext_cfg["results_path"],
                params={"cursor": cursor},
            )
            collected.extend(
                parse_page_listings(page_results, ext_cfg, normalize_whitespace)
            )
        except (requests.RequestException, RuntimeError, json.JSONDecodeError) as exc:
            print(f"Stopped on page {page_num}: {exc}", file=sys.stderr)
            break

    df = pd.DataFrame(
        collected,
        columns=["Name", "Prices", "Stars and reviews", "Description"],
    )

    if deduplicate and not df.empty:
        before = len(df)
        df = df.drop_duplicates().reset_index(drop=True)
        removed = before - len(df)
        if removed:
            print(f"Removed {removed} duplicate rows across paginated cursors.")

    return df


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Scrape Airbnb listings from deferred-state JSON into CSV or JSON."
    )
    parser.add_argument("--url", default=DEFAULT_URL, help="Airbnb search results URL")
    parser.add_argument(
        "--output",
        default=DEFAULT_OUTPUT,
        help="Output filename without extension",
    )
    parser.add_argument(
        "--max-pages",
        type=int,
        default=DEFAULT_MAX_PAGES,
        help="Maximum cursor pages to fetch (omit for all available cursors)",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=DEFAULT_DELAY_SECONDS,
        help="Delay in seconds between page requests",
    )
    parser.add_argument(
        "--no-dedupe",
        action="store_true",
        help="Keep duplicate rows returned across cursor pages",
    )
    parser.add_argument(
        "--keep-newlines",
        action="store_true",
        help="Preserve raw embedded newlines inside descriptions",
    )
    parser.add_argument(
        "--config",
        type=Path,
        default=CONFIG_PATH,
        help="Path to extraction_config.json",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    ext_cfg = load_extraction_config(args.config)
    output_base = args.output.removesuffix(".csv").removesuffix(".json")

    deduplicate = DEDUPLICATE_DEFAULT and not args.no_dedupe
    normalize_whitespace = CLEAN_WHITESPACE_DEFAULT and not args.keep_newlines

    df = scrape_airbnb(
        start_url=args.url,
        ext_cfg=ext_cfg,
        max_pages=args.max_pages,
        delay_seconds=max(0.0, args.delay),
        deduplicate=deduplicate,
        normalize_whitespace=normalize_whitespace,
    )

    print(df)
    print(f"Total rows saved: {len(df)}")

    if df.empty:
        print(
            "Warning: 0 rows extracted. Inspect extraction_config.json against live Airbnb HTML.",
            file=sys.stderr,
        )
    else:
${exportLines.join('\n')}

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
`;
}

export function generateCssPythonScraper(config: ScraperConfig): string {
  const origin = extractOrigin(config.targetUrl);
  const outputBase = normalizeBaseFilename(config.outputFilename, 'airbnb_listings');
  const maxPagesExpr = config.unlimitedPages
    ? 'None'
    : String(Math.max(1, Math.round(config.maxPages)));
  const delayVal = Number(config.requestDelaySeconds.toFixed(1));
  const timeoutVal = Math.max(5, Math.round(config.requestTimeoutSeconds));
  const headersBlock = config.includeUserAgent
    ? `HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-IN,en;q=0.9",
}`
    : `HEADERS = {}`;

  const alignmentBlock = config.safeAlignment
    ? `def build_dataframe(columns: dict[str, list[str]]) -> pd.DataFrame:
    """Pad shorter lists with empty strings so mismatched Airbnb cards never crash."""
    max_len = max((len(values) for values in columns.values()), default=0)
    padded = {
        key: values + [""] * (max_len - len(values))
        for key, values in columns.items()
    }
    return pd.DataFrame(padded)`
    : `def build_dataframe(columns: dict[str, list[str]]) -> pd.DataFrame:
    """Build DataFrame directly; requires equal element counts across columns."""
    return pd.DataFrame(columns)`;

  const exportLines = buildExportLines(config);

  return `"""Configurable Airbnb listings scraper (CSS selectors mode).

Adapted from the WsCube Tech tutorial (${VIDEO_TUTORIAL_URL})
with editable selectors, pagination limits, and clean UTF-8 exports.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

import pandas as pd
import requests
from bs4 import BeautifulSoup

BASE_URL = "${escapePythonString(origin)}"
DEFAULT_URL = "${escapePythonString(config.targetUrl.trim())}"
DEFAULT_OUTPUT = "${escapePythonString(outputBase)}"
DEFAULT_MAX_PAGES = ${maxPagesExpr}
DEFAULT_DELAY_SECONDS = ${delayVal}
REQUEST_TIMEOUT_SECONDS = ${timeoutVal}
SELECTORS_PATH = Path(__file__).with_name("selectors.json")

${headersBlock}


def load_selectors(path: Path = SELECTORS_PATH) -> dict:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def extract_values(soup: BeautifulSoup, rule: dict) -> list[str]:
    elements = soup.find_all(rule["tag"], {rule["attr"]: rule["value"]})
    return [el.get_text(strip=True) for el in elements]


def find_next_page(soup: BeautifulSoup, rule: dict, base_url: str) -> str | None:
    anchor = soup.find(rule["tag"], {rule["attr"]: rule["value"]})
    if not anchor:
        return None
    href = anchor.get("href")
    if not href:
        return None
    return urljoin(base_url, href)


${alignmentBlock}


def scrape_airbnb(
    start_url: str,
    selectors: dict,
    max_pages: int | None = DEFAULT_MAX_PAGES,
    delay_seconds: float = DEFAULT_DELAY_SECONDS,
) -> pd.DataFrame:
    session = requests.Session()
    session.headers.update(HEADERS)

    collected: dict[str, list[str]] = {
        selectors["name"]["column"]: [],
        selectors["price"]["column"]: [],
        selectors["reviews"]["column"]: [],
        selectors["description"]["column"]: [],
    }

    current_url: str | None = start_url
    page_number = 0

    while current_url:
        if max_pages is not None and page_number >= max_pages:
            break

        page_number += 1
        print(f"Fetching page {page_number}: {current_url}")

        try:
            response = session.get(current_url, timeout=REQUEST_TIMEOUT_SECONDS)
            response.raise_for_status()
        except requests.RequestException as exc:
            print(f"Stopped on page {page_number} due to request error: {exc}", file=sys.stderr)
            break

        soup = BeautifulSoup(response.text, "lxml")

        for field_key in ("name", "price", "reviews", "description"):
            rule = selectors[field_key]
            values = extract_values(soup, rule)
            collected[rule["column"]].extend(values)

        next_url = find_next_page(soup, selectors["next_page"], BASE_URL)
        if not next_url or next_url == current_url:
            print("No further pagination link found.")
            break

        current_url = next_url
        if delay_seconds > 0 and (max_pages is None or page_number < max_pages):
            time.sleep(delay_seconds)

    df = build_dataframe(collected)
    ${config.deduplicateRows ? 'if not df.empty:\n        df = df.drop_duplicates().reset_index(drop=True)' : 'pass'}
    return df


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Scrape Airbnb listing pages into CSV or JSON.")
    parser.add_argument("--url", default=DEFAULT_URL, help="Starting Airbnb search results URL")
    parser.add_argument("--output", default=DEFAULT_OUTPUT, help="Output filename without extension")
    parser.add_argument(
        "--max-pages",
        type=int,
        default=DEFAULT_MAX_PAGES,
        help="Maximum number of result pages to crawl",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=DEFAULT_DELAY_SECONDS,
        help="Delay in seconds between page requests",
    )
    parser.add_argument(
        "--selectors",
        type=Path,
        default=SELECTORS_PATH,
        help="Path to CSS selector configuration JSON",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    selectors = load_selectors(args.selectors)
    output_base = args.output.removesuffix(".csv").removesuffix(".json")

    df = scrape_airbnb(
        start_url=args.url,
        selectors=selectors,
        max_pages=args.max_pages,
        delay_seconds=max(0.0, args.delay),
    )

    print(df)
    print(f"Total rows collected: {len(df)}")

    if df.empty:
        print(
            "Warning: 0 rows extracted. Inspect live Airbnb HTML and update selectors.json.",
            file=sys.stderr,
        )
    else:
${exportLines.join('\n')}

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
`;
}

export function generatePythonScraper(config: ScraperConfig): string {
  return config.extractionMode === 'deferred-json'
    ? generateDeferredJsonScraper(config)
    : generateCssPythonScraper(config);
}

export function generateRequirementsTxt(): string {
  return `requests>=2.31.0
beautifulsoup4>=4.12.0
pandas>=2.1.0
lxml>=5.0.0
`;
}

export function generateGitignore(config: ScraperConfig): string {
  const keepLines: string[] = [];
  if (config.extractionMode === 'deferred-json') {
    keepLines.push('!extraction_config.json');
  } else {
    keepLines.push('!selectors.json');
  }
  if (config.includeSampleDataset) {
    keepLines.push('!data/airbnb_delhi.csv');
  }

  return `# Python bytecode and caches
__pycache__/
*.py[cod]
*$py.class
.pytest_cache/

# Virtual environments
.venv/
venv/
env/

# Generated datasets and local JSON outputs
*.csv
*.json
${keepLines.join('\n')}

# IDE and OS files
.idea/
.vscode/
.DS_Store
Thumbs.db
`;
}

export function generateLicense(license: LicenseType, year: number, author: string): string {
  const holder = author.trim() || 'Repository Author';
  switch (license) {
    case 'MIT':
      return `MIT License

Copyright (c) ${year} ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
    case 'Apache-2.0':
      return `Apache License 2.0 (SPDX: Apache-2.0)

Copyright ${year} ${holder}

This repository is licensed under the Apache License, Version 2.0.
Full license text: https://www.apache.org/licenses/LICENSE-2.0

Replace this notice with the complete Apache-2.0 text before formal distribution.
`;
    case 'GPL-3.0':
      return `GNU General Public License v3.0 (SPDX: GPL-3.0-only)

Copyright (C) ${year} ${holder}

This repository is licensed under the GNU General Public License v3.0.
Full license text: https://www.gnu.org/licenses/gpl-3.0.txt

Replace this notice with the complete GPL-3.0 text before formal distribution.
`;
    case 'Unlicense':
      return `The Unlicense (SPDX: Unlicense)

Dedicated to the public domain by ${holder} (${year}).
Full statement: https://unlicense.org/
`;
  }
}

export function generateGitHubWorkflow(config: ScraperConfig): string {
  const scriptFile = normalizeScriptFilename(config.scriptFilename);
  const pyFiles = [scriptFile];
  if (config.includeUploadedScript && scriptFile !== 'webscr_original.py') {
    pyFiles.push('webscr_original.py');
  }
  if (config.includeOriginalVideoScript) {
    pyFiles.push('project2_original.py');
  }
  const configFile =
    config.extractionMode === 'deferred-json'
      ? 'extraction_config.json'
      : 'selectors.json';

  return `name: Python syntax check

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.11"

      - name: Validate Python syntax
        run: python -m py_compile ${pyFiles.join(' ')}

      - name: Validate ${configFile}
        run: python -c "import json; json.load(open('${configFile}', encoding='utf-8'))"
`;
}

export function generateReadme(config: ScraperConfig, sampleCsv?: string): string {
  const scriptFile = normalizeScriptFilename(config.scriptFilename);
  const outputBase = normalizeBaseFilename(config.outputFilename, 'airbnb_delhi');
  const formatSummary =
    config.exportFormat === 'both'
      ? `\`${outputBase}.csv\` and \`${outputBase}.json\``
      : config.exportFormat === 'json'
        ? `\`${outputBase}.json\``
        : `\`${outputBase}.csv\``;
  const maxPagesText = config.unlimitedPages
    ? 'All cursor pages returned by Airbnb'
    : `${config.maxPages} pages`;
  const csvNote =
    config.exportFormat !== 'json'
      ? config.utf8Bom
        ? 'CSV output uses `utf-8-sig` (UTF-8 BOM) so `₹` symbols open cleanly in Microsoft Excel.'
        : 'CSV output uses standard `utf-8` encoding.'
      : 'JSON output uses UTF-8 with `ensure_ascii=False` so currency symbols remain readable.';
  const repoSlug = config.repoName.trim() || 'airbnb-delhi-scraper';
  const username = config.githubUsername.trim() || 'your-username';
  const isJson = config.extractionMode === 'deferred-json';
  const configFile = isJson ? 'extraction_config.json' : 'selectors.json';

  const stats =
    config.includeSampleDataset && sampleCsv
      ? computeDatasetStats(parseCsv(sampleCsv))
      : null;

  const filesRows = [
    `| \`${scriptFile}\` | ${
      isJson
        ? 'Upgraded scraper parsing `data-deferred-state-0` JSON with cursor pagination'
        : 'Configurable CSS selector scraper with pagination limits'
    } |`,
    `| \`${configFile}\` | ${
      isJson
        ? 'Externalized script attribute, JSON paths, and field mappings'
        : 'Editable HTML tag and attribute selectors for Airbnb cards'
    } |`,
    config.includeUploadedScript
      ? '| `webscr_original.py` | Original unmodified `webscr.py` script using cursor pagination |'
      : null,
    config.includeOriginalVideoScript
      ? '| `project2_original.py` | Original CSS-class script from the WsCube Tech video tutorial |'
      : null,
    config.includeSampleDataset
      ? '| `data/airbnb_delhi.csv` | Real sample output dataset captured from New Delhi listings |'
      : null,
    '| `requirements.txt` | Python dependencies (`requests`, `beautifulsoup4`, `pandas`, `lxml`) |',
    '| `.gitignore` | Ignores caches, virtualenvs, and local outputs while keeping sample data |',
    `| \`LICENSE\` | ${config.license} license notice |`,
    config.includeGitHubAction
      ? '| `.github/workflows/python-check.yml` | GitHub Actions syntax and JSON validation on push |'
      : null,
  ].filter(Boolean);

  const sampleSection = stats
    ? `
## Included sample dataset (\`data/airbnb_delhi.csv\`)

| Metric | Value |
| --- | --- |
| Total scraped rows | ${stats.totalRows} |
| Unique listings | ${stats.uniqueRows} |
| Duplicate rows across cursors | ${stats.duplicateRows} |
| Missing prices (\`primaryLine.price\`) | ${stats.missingPrices} |
| Listings marked \`New\` | ${stats.newListings} |
| Descriptions with embedded newlines | ${stats.embeddedNewlines} |
${stats.avgPrice ? `| Price range (average) | ₹${stats.minPrice?.toLocaleString('en-IN')} – ₹${stats.maxPrice?.toLocaleString('en-IN')} (avg ₹${stats.avgPrice.toLocaleString('en-IN')}) |` : ''}
${stats.avgRating ? `| Average rating | ${stats.avgRating} / 5.0 |` : ''}

> **Note:** Running \`${scriptFile}\` with the default cleanup flags automatically drops duplicate cursor rows and collapses embedded newlines inside listing descriptions.
`
    : '';

  const schemaSection = isJson
    ? `## Updating extraction paths

Airbnb occasionally changes keys inside \`${config.jsonConfig.scriptAttr}\`. Inspect the page source, locate the script tag, and adjust \`extraction_config.json\` without modifying Python code:

| Setting | Current Value |
| --- | --- |
| Script attribute | \`${config.jsonConfig.scriptAttr}\` |
| Results path | \`${config.jsonConfig.resultsPath}\` |
| Pagination cursors | \`${config.jsonConfig.cursorsPath}\` |
| Items key | \`${config.jsonConfig.itemsKey}\` |
| Title / Price / Reviews / Description | \`${config.jsonConfig.titleKey}\` · \`${config.jsonConfig.pricePath}\` · \`${config.jsonConfig.reviewsKey}\` · \`${config.jsonConfig.descriptionKey}\` |`
    : `## Updating Airbnb CSS selectors

Airbnb regularly changes its generated CSS class names. Update \`selectors.json\` if a run extracts \`0\` rows:

| Field | Tag | Attribute | Current Value |
| --- | --- | --- | --- |
| ${config.selectors.name.columnName} | \`${config.selectors.name.tag}\` | \`${config.selectors.name.attr}\` | \`${config.selectors.name.value}\` |
| ${config.selectors.price.columnName} | \`${config.selectors.price.tag}\` | \`${config.selectors.price.attr}\` | \`${config.selectors.price.value}\` |
| ${config.selectors.reviews.columnName} | \`${config.selectors.reviews.tag}\` | \`${config.selectors.reviews.attr}\` | \`${config.selectors.reviews.value}\` |
| ${config.selectors.description.columnName} | \`${config.selectors.description.tag}\` | \`${config.selectors.description.attr}\` | \`${config.selectors.description.value}\` |
| Next page | \`${config.selectors.nextPage.tag}\` | \`${config.selectors.nextPage.attr}\` | \`${config.selectors.nextPage.value}\` |`;

  return `# ${repoSlug}

${config.description.trim()}

Built around the modern deferred-state JSON extraction workflow (\`webscr_original.py\`) with optional legacy comparison to the [WsCube Tech tutorial](${VIDEO_TUTORIAL_URL}).

## Quick start

\`\`\`bash
git clone https://github.com/${username}/${repoSlug}.git
cd ${repoSlug}
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python ${scriptFile}
\`\`\`

## CLI options

\`\`\`bash
python ${scriptFile} \\
  --url "${config.targetUrl.trim()}" \\
  --output ${outputBase} \\
  --max-pages ${config.unlimitedPages ? 10 : Math.max(1, Math.round(config.maxPages))} \\
  --delay ${Number(config.requestDelaySeconds.toFixed(1))}
\`\`\`

## Current defaults

- **Extraction method:** ${isJson ? 'Embedded JSON (`data-deferred-state-0`) + cursor pagination' : 'CSS selectors (BeautifulSoup)'}
- **Output file(s):** ${formatSummary}
- **Pagination limit:** ${maxPagesText}
- **Request delay:** ${Number(config.requestDelaySeconds.toFixed(1))}s between pages
- **Row cleanup:** ${config.deduplicateRows ? 'Deduplicate enabled' : 'Keep duplicates'} · ${config.cleanWhitespace ? 'Collapse embedded newlines' : 'Keep raw whitespace'}
- **Encoding:** ${csvNote}
- **Pandas index column:** ${config.dropIndex ? 'Removed (`index=False`)' : 'Included (`index=True`)'}
${sampleSection}
## Repository layout

| File | Purpose |
| --- | --- |
${filesRows.join('\n')}

${schemaSection}

## Responsible scraping note

This repository is intended for educational and analytical use. Respect target site terms of service, keep request delays polite, and handle missing fields gracefully.

## License

Licensed under **${config.license}**. See \`LICENSE\` for details.
`;
}

export function generateRepositoryFiles(
  config: ScraperConfig,
  sampleCsvContent?: string
): GeneratedFile[] {
  const scriptFile = normalizeScriptFilename(config.scriptFilename);
  const isJson = config.extractionMode === 'deferred-json';

  const files: GeneratedFile[] = [
    makeFile(
      'README.md',
      'markdown',
      generateReadme(config, sampleCsvContent),
      'Project docs, setup commands, dataset quality metrics, and schema notes'
    ),
    makeFile(
      scriptFile,
      'python',
      generatePythonScraper(config),
      isJson
        ? 'Upgraded deferred-state JSON scraper with deduplication and clean exports'
        : 'Configurable CSS selector scraper with pagination limits and clean exports'
    ),
    isJson
      ? makeFile(
          'extraction_config.json',
          'json',
          generateExtractionConfigJson(config),
          'Externalized script attribute, JSON traversal paths, and field keys'
        )
      : makeFile(
          'selectors.json',
          'json',
          generateSelectorsJson(config),
          'Externalized HTML tag and attribute selectors for quick updates'
        ),
  ];

  if (config.includeUploadedScript && scriptFile !== 'webscr_original.py') {
    files.push(
      makeFile(
        'webscr_original.py',
        'python',
        generateUploadedScript(),
        'Exact unmodified copy of your uploaded webscr.py script'
      )
    );
  }

  if (config.includeOriginalVideoScript) {
    files.push(
      makeFile(
        'project2_original.py',
        'python',
        generateOriginalVideoScript(),
        'Exact unmodified legacy CSS-class script from the WsCube Tech video'
      )
    );
  }

  if (config.includeSampleDataset && sampleCsvContent) {
    files.push(
      makeFile(
        'data/airbnb_delhi.csv',
        'csv',
        sampleCsvContent,
        'Actual sample CSV dataset scraped from New Delhi Airbnb listings'
      )
    );
  }

  files.push(
    makeFile(
      'requirements.txt',
      'text',
      generateRequirementsTxt(),
      'Minimum Python package requirements'
    ),
    makeFile(
      '.gitignore',
      'gitignore',
      generateGitignore(config),
      'Excludes caches, virtualenvs, and local runs while keeping config/sample data'
    ),
    makeFile(
      'LICENSE',
      'text',
      generateLicense(config.license, config.licenseYear, config.githubUsername),
      `${config.license} repository license file`
    )
  );

  if (config.includeGitHubAction) {
    files.push(
      makeFile(
        '.github/workflows/python-check.yml',
        'yaml',
        generateGitHubWorkflow(config),
        'GitHub Actions workflow validating Python syntax and JSON config'
      )
    );
  }

  return files;
}

export interface GitCommandStep {
  title: string;
  command: string;
  note: string;
}

export function getGitCommands(config: ScraperConfig): GitCommandStep[] {
  const repo = config.repoName.trim() || 'airbnb-delhi-scraper';
  const user = config.githubUsername.trim() || 'your-username';
  return [
    {
      title: '1. Unzip and enter the folder',
      command: `unzip ${repo}.zip && cd ${repo}`,
      note: 'Extract the downloaded archive into your workspace directory.',
    },
    {
      title: '2. Initialize Git and make the first commit',
      command: `git init && git branch -M main && git add . && git commit -m "Initial commit: Airbnb scraper repository"`,
      note: 'Stages scripts, docs, extraction config, and the optional sample dataset while ignoring caches.',
    },
    {
      title: '3. Connect your empty GitHub repo and push',
      command: `git remote add origin https://github.com/${user}/${repo}.git && git push -u origin main`,
      note: `Create an empty public or private repository named "${repo}" on GitHub first.`,
    },
  ];
}
