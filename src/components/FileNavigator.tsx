import { Search, X, FileCode2, FileJson, FileText, FileCog, Table2 } from 'lucide-react';
import { GeneratedFile } from '../types/scraper';
import { formatBytes } from '../utils/repoGenerator';

interface FileNavigatorProps {
  files: GeneratedFile[];
  selectedPath: string;
  onSelectFile: (path: string) => void;
  filter: string;
  onFilterChange: (value: string) => void;
  totalBytes: number;
}

function FileIcon({ language }: { language: GeneratedFile['language'] }) {
  const cls = 'w-4 h-4 text-[#6A6A6A] shrink-0';
  switch (language) {
    case 'python':
      return <FileCode2 className={cls} aria-hidden="true" />;
    case 'json':
      return <FileJson className={cls} aria-hidden="true" />;
    case 'csv':
      return <Table2 className={cls} aria-hidden="true" />;
    case 'yaml':
    case 'gitignore':
      return <FileCog className={cls} aria-hidden="true" />;
    default:
      return <FileText className={cls} aria-hidden="true" />;
  }
}

export function FileNavigator({
  files,
  selectedPath,
  onSelectFile,
  filter,
  onFilterChange,
  totalBytes,
}: FileNavigatorProps) {
  const query = filter.trim().toLowerCase();
  const visibleFiles = query
    ? files.filter(
        (f) =>
          f.path.toLowerCase().includes(query) ||
          f.summary.toLowerCase().includes(query)
      )
    : files;

  return (
    <aside
      aria-label="Repository files"
      className="flex flex-col bg-[#F7F7F7] border-r border-[#EBEBEB] h-full min-h-0"
    >
      <div className="p-4 border-b border-[#EBEBEB]">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-semibold text-[#222222]">
            Repository files
          </h2>
          <span className="text-xs text-[#6A6A6A] tabular-nums whitespace-nowrap">
            {files.length} · {formatBytes(totalBytes)}
          </span>
        </div>

        <div className="relative">
          <label htmlFor="file-filter-input" className="sr-only">
            Filter repository files
          </label>
          <Search
            className="w-3.5 h-3.5 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="file-filter-input"
            type="text"
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="Filter files..."
            className="w-full h-9 pl-8 pr-8 rounded-lg bg-white border border-[#DDDDDD] text-xs text-[#222222] placeholder:text-[#8C8C8C] transition-colors focus:border-[#222222]"
          />
          {filter && (
            <button
              type="button"
              onClick={() => onFilterChange('')}
              aria-label="Clear file filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6A6A6A] hover:text-[#222222]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-0.5">
        {visibleFiles.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-[#222222] mb-1">
              No matching files
            </p>
            <p className="text-xs text-[#6A6A6A] mb-3">
              Try a different filename keyword.
            </p>
            <button
              type="button"
              onClick={() => onFilterChange('')}
              className="px-3 py-1.5 rounded-lg border border-[#DDDDDD] bg-white text-xs font-medium text-[#222222] hover:bg-[#F7F7F7] transition-colors whitespace-nowrap"
            >
              Clear filter
            </button>
          </div>
        ) : (
          visibleFiles.map((file) => {
            const isSelected = file.path === selectedPath;
            const parts = file.path.split('/');
            const filename = parts.pop() || file.path;
            const dir = parts.length > 0 ? `${parts.join('/')}/` : '';

            return (
              <button
                key={file.path}
                type="button"
                onClick={() => onSelectFile(file.path)}
                aria-current={isSelected ? 'true' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-lg flex items-start gap-2.5 transition-colors duration-150 ${
                  isSelected
                    ? 'bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#E5E5E5]'
                    : 'text-[#4A4A4A] border border-transparent hover:bg-[#EFEFEF]'
                }`}
              >
                <div className="mt-0.5">
                  <FileIcon language={file.language} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs font-medium truncate text-[#222222]">
                    {dir && (
                      <span className="text-[#8C8C8C] font-normal">{dir}</span>
                    )}
                    {filename}
                  </div>
                  <div className="text-[11px] text-[#6A6A6A] tabular-nums mt-0.5">
                    {file.lines} lines · {formatBytes(file.bytes)}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
