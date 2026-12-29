export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export interface DatasetStats {
  totalRows: number;
  uniqueRows: number;
  duplicateRows: number;
  missingPrices: number;
  newListings: number;
  embeddedNewlines: number;
  avgPrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  avgRating: number | null;
}

/**
 * RFC-4180 compliant CSV parser handling quoted commas, escaped double quotes,
 * CRLF endings, and embedded newlines inside quoted fields.
 */
export function parseCsv(input: string): ParsedCsv {
  const clean = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') {
          i++;
        }
        row.push(field);
        records.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        records.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  const nonEmpty = records.filter(
    (r) => !(r.length === 1 && r[0].trim() === '')
  );
  if (nonEmpty.length === 0) {
    return { headers: [], rows: [] };
  }

  return {
    headers: nonEmpty[0],
    rows: nonEmpty.slice(1),
  };
}

export function computeDatasetStats(parsed: ParsedCsv): DatasetStats {
  const priceIdx = parsed.headers.findIndex((h) => h.toLowerCase().includes('price'));
  const reviewIdx = parsed.headers.findIndex(
    (h) => h.toLowerCase().includes('review') || h.toLowerCase().includes('star')
  );
  const descIdx = parsed.headers.findIndex((h) => h.toLowerCase().includes('desc'));

  const seen = new Set<string>();
  let missingPrices = 0;
  let newListings = 0;
  let embeddedNewlines = 0;
  const prices: number[] = [];
  const ratings: number[] = [];

  for (const row of parsed.rows) {
    const key = row.map((cell) => (cell || '').trim()).join('\u0000');
    seen.add(key);

    if (priceIdx >= 0) {
      const rawPrice = (row[priceIdx] || '').trim();
      if (!rawPrice) {
        missingPrices++;
      } else {
        const digits = rawPrice.replace(/[^\d]/g, '');
        if (digits) {
          prices.push(Number(digits));
        }
      }
    }

    if (reviewIdx >= 0) {
      const rawRev = (row[reviewIdx] || '').trim();
      if (rawRev.toLowerCase() === 'new') {
        newListings++;
      } else {
        const match = rawRev.match(/^(\d+(?:\.\d+)?)/);
        if (match) {
          ratings.push(Number(match[1]));
        }
      }
    }

    if (descIdx >= 0) {
      const rawDesc = row[descIdx] || '';
      if (rawDesc.includes('\n') || rawDesc.includes('\r')) {
        embeddedNewlines++;
      }
    }
  }

  const totalRows = parsed.rows.length;
  const uniqueRows = seen.size;

  return {
    totalRows,
    uniqueRows,
    duplicateRows: Math.max(0, totalRows - uniqueRows),
    missingPrices,
    newListings,
    embeddedNewlines,
    avgPrice:
      prices.length > 0
        ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
        : null,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    maxPrice: prices.length > 0 ? Math.max(...prices) : null,
    avgRating:
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2))
        : null,
  };
}
