import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { computeDatasetStats, parseCsv } from '../utils/csvParser';

interface CsvPreviewProps {
  content: string;
}

const PAGE_SIZE = 40;

export function CsvPreview({ content }: CsvPreviewProps) {
  const [query, setQuery] = useState('');
  const [uniqueOnly, setUniqueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const parsed = useMemo(() => parseCsv(content), [content]);
  const stats = useMemo(() => computeDatasetStats(parsed), [parsed]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    const out: string[][] = [];

    for (const row of parsed.rows) {
      if (uniqueOnly) {
        const key = row.map((c) => (c || '').trim()).join('\u0000');
        if (seen.has(key)) continue;
        seen.add(key);
      }
      if (q && !row.some((cell) => (cell || '').toLowerCase().includes(q))) {
        continue;
      }
      out.push(row);
    }
    return out;
  }, [parsed.rows, query, uniqueOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredRows.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-6 py-4 border-b border-[#EBEBEB] bg-[#FAF9F8] space-y-3 shrink-0">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div>
            <span className="text-[#6A6A6A]">Rows: </span>
            <span className="font-semibold text-[#222222] tabular-nums">
              {stats.totalRows}
            </span>
          </div>
          <div>
            <span className="text-[#6A6A6A]">Unique: </span>
            <span className="font-semibold text-[#222222] tabular-nums">
              {stats.uniqueRows}
            </span>
          </div>
          <div>
            <span className="text-[#6A6A6A]">Duplicates: </span>
            <span className="font-semibold text-[#9A4D00] tabular-nums">
              {stats.duplicateRows}
            </span>
          </div>
          <div>
            <span className="text-[#6A6A6A]">Missing price: </span>
            <span className="font-semibold text-[#222222] tabular-nums">
              {stats.missingPrices}
            </span>
          </div>
          <div>
            <span className="text-[#6A6A6A]">New: </span>
            <span className="font-semibold text-[#222222] tabular-nums">
              {stats.newListings}
            </span>
          </div>
          {stats.avgPrice !== null && (
            <div>
              <span className="text-[#6A6A6A]">Avg price: </span>
              <span className="font-semibold text-[#222222] tabular-nums">
                ₹{stats.avgPrice.toLocaleString('en-IN')}
              </span>
            </div>
          )}
          {stats.avgRating !== null && (
            <div>
              <span className="text-[#6A6A6A]">Avg rating: </span>
              <span className="font-semibold text-[#222222] tabular-nums">
                {stats.avgRating}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <label htmlFor="csv-search-input" className="sr-only">
              Search listings
            </label>
            <Search
              className="w-3.5 h-3.5 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="csv-search-input"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search neighborhood, price, description..."
              className="w-full h-9 pl-8 pr-8 rounded-lg bg-white border border-[#DDDDDD] text-xs text-[#222222] placeholder:text-[#8C8C8C] focus:border-[#222222]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear dataset search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6A6A6A] hover:text-[#222222]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setUniqueOnly((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={uniqueOnly}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                uniqueOnly
                  ? 'border-[#222222] bg-[#222222] text-white'
                  : 'border-[#DDDDDD] bg-white text-[#222222] hover:bg-[#F7F7F7]'
              }`}
            >
              {uniqueOnly ? 'Unique rows only' : 'Show unique only'}
            </button>

            <span className="text-xs text-[#6A6A6A] tabular-nums whitespace-nowrap">
              {filteredRows.length} shown
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto studio-scroll">
        {pageRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#222222]">
              No matching listings
            </p>
            <p className="text-xs text-[#6A6A6A] mt-1 mb-3">
              Clear your search to view the full captured dataset.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setUniqueOnly(false);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#DDDDDD] bg-white text-xs font-medium text-[#222222] hover:bg-[#F7F7F7]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-white border-b border-[#EBEBEB] z-10">
              <tr>
                <th className="pl-6 pr-3 py-2.5 text-[11px] font-semibold text-[#6A6A6A] w-12 text-right tabular-nums">
                  #
                </th>
                {parsed.headers.map((head) => (
                  <th
                    key={head}
                    className={`px-3 py-2.5 text-xs font-semibold text-[#222222] whitespace-nowrap ${
                      head.toLowerCase().includes('price') ? 'text-right' : ''
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB]">
              {pageRows.map((row, idx) => (
                <tr key={startIdx + idx} className="hover:bg-[#FAF9F8]">
                  <td className="pl-6 pr-3 py-2.5 text-[11px] text-[#8C8C8C] text-right tabular-nums align-top">
                    {startIdx + idx + 1}
                  </td>
                  {parsed.headers.map((head, cIdx) => {
                    const value = (row[cIdx] || '').replace(/\s+/g, ' ').trim();
                    const isPrice = head.toLowerCase().includes('price');
                    return (
                      <td
                        key={head}
                        className={`px-3 py-2.5 text-xs align-top ${
                          isPrice
                            ? 'text-right font-mono tabular-nums whitespace-nowrap text-[#222222]'
                            : 'text-[#3A3A3A]'
                        }`}
                      >
                        {value || (
                          <span className="text-[#A3A3A3] italic">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="px-6 py-2.5 border-t border-[#EBEBEB] bg-white flex items-center justify-between text-xs text-[#6A6A6A] shrink-0">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-lg border border-[#DDDDDD] bg-white text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-lg border border-[#DDDDDD] bg-white text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
