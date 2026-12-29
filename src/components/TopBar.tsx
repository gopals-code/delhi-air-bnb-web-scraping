import { Download } from 'lucide-react';
import { StudioView } from '../types/scraper';

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  onDownloadZip: () => void;
  isDownloading: boolean;
  errorCount: number;
}

const NAV_ITEMS: Array<{ id: StudioView; label: string }> = [
  { id: 'configure', label: 'Configure' },
  { id: 'selectors', label: 'Extraction' },
  { id: 'preview', label: 'Preview' },
  { id: 'export', label: 'Export' },
];

export function TopBar({
  activeView,
  onSelectView,
  onDownloadZip,
  isDownloading,
  errorCount,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#EBEBEB] px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
      <button
        type="button"
        onClick={() => onSelectView('configure')}
        className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#222222] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
      >
        StayScrape
      </button>

      <nav
        aria-label="Studio sections"
        className="hidden sm:flex items-center gap-6 lg:gap-8"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[#222222]'
                  : 'text-[#6A6A6A] hover:text-[#222222]'
              }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 bottom-0 h-[2px] rounded-full ${
                  isActive ? 'bg-[#222222]' : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isDownloading}
          title={
            errorCount > 0
              ? `${errorCount} configuration issue${errorCount === 1 ? '' : 's'} to review`
              : 'Download complete GitHub-ready ZIP repository'
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isDownloading ? 'Packaging...' : 'Download ZIP'}</span>
        </button>
      </div>
    </header>
  );
}
