import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  DEFAULT_CONFIG,
  DEFAULT_JSON_CONFIG,
  RailTab,
  SAMPLE_CSV_URL,
  SavedPreset,
  ScraperConfig,
  StudioView,
  cloneSelectors,
} from './types/scraper';
import { formatBytes, generateRepositoryFiles } from './utils/repoGenerator';
import { hasBlockingErrors, validateConfig } from './utils/validation';
import { downloadRepositoryZip } from './utils/zipExport';
import { TopBar } from './components/TopBar';
import { ConfigRail } from './components/ConfigRail';
import { FileNavigator } from './components/FileNavigator';
import { CodePreview } from './components/CodePreview';
import { ExportView } from './components/ExportView';

const STORAGE_CONFIG_KEY = 'stayscrape_config_v2';
const STORAGE_PRESETS_KEY = 'stayscrape_presets_v1';

function hydrateConfig(raw: Partial<ScraperConfig>): ScraperConfig {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    jsonConfig: {
      ...DEFAULT_JSON_CONFIG,
      ...(raw.jsonConfig || {}),
    },
    selectors: raw.selectors
      ? {
          name: { ...DEFAULT_CONFIG.selectors.name, ...raw.selectors.name },
          price: { ...DEFAULT_CONFIG.selectors.price, ...raw.selectors.price },
          reviews: { ...DEFAULT_CONFIG.selectors.reviews, ...raw.selectors.reviews },
          description: {
            ...DEFAULT_CONFIG.selectors.description,
            ...raw.selectors.description,
          },
          nextPage: { ...DEFAULT_CONFIG.selectors.nextPage, ...raw.selectors.nextPage },
        }
      : cloneSelectors(DEFAULT_CONFIG.selectors),
  };
}

function loadInitialConfig(): ScraperConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return hydrateConfig(JSON.parse(raw) as Partial<ScraperConfig>);
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadInitialPresets(): SavedPreset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedPreset[]) : [];
  } catch {
    return [];
  }
}

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [config, setConfig] = useState<ScraperConfig>(() => loadInitialConfig());
  const [presets, setPresets] = useState<SavedPreset[]>(() => loadInitialPresets());
  const [sampleCsv, setSampleCsv] = useState<string>('');
  const [activeView, setActiveView] = useState<StudioView>('configure');
  const [railTab, setRailTab] = useState<RailTab>('project');
  const [selectedPath, setSelectedPath] = useState<string>('webscr.py');
  const [fileFilter, setFileFilter] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch(SAMPLE_CSV_URL)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (active && text) setSampleCsv(text);
      })
      .catch(() => {
        // Sample CSV is optional when running offline
      });
    return () => {
      active = false;
    };
  }, []);

  const files = useMemo(
    () => generateRepositoryFiles(config, sampleCsv || undefined),
    [config, sampleCsv]
  );
  const issues = useMemo(() => validateConfig(config), [config]);
  const errorCount = useMemo(
    () => issues.filter((i) => i.severity === 'error').length,
    [issues]
  );
  const totalBytes = useMemo(
    () => files.reduce((sum, file) => sum + file.bytes, 0),
    [files]
  );

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) || files[0],
    [files, selectedPath]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage quota errors
    }
  }, [presets]);

  useEffect(() => {
    if (!files.some((f) => f.path === selectedPath) && files.length > 0) {
      setSelectedPath(files[0].path);
    }
  }, [files, selectedPath]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function notify(message: string, tone: 'success' | 'error' = 'success') {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }

  function handleSelectView(view: StudioView) {
    setActiveView(view);
    if (view === 'selectors') {
      setRailTab('selectors');
    } else if (view === 'configure') {
      setRailTab('project');
    }
  }

  function handleRailTabChange(tab: RailTab) {
    setRailTab(tab);
    if (tab === 'selectors') {
      setActiveView('selectors');
      const targetConfigFile =
        config.extractionMode === 'deferred-json'
          ? 'extraction_config.json'
          : 'selectors.json';
      if (files.some((f) => f.path === targetConfigFile)) {
        setSelectedPath(targetConfigFile);
      }
    } else if (activeView !== 'export') {
      setActiveView('configure');
    }
  }

  function handleSavePreset(name: string) {
    const newPreset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      savedAt: new Date().toISOString(),
      config: {
        ...config,
        jsonConfig: { ...config.jsonConfig },
        selectors: cloneSelectors(config.selectors),
      },
    };
    setPresets((prev) => [newPreset, ...prev]);
    notify(`Saved preset "${name}".`);
  }

  function handleLoadPreset(preset: SavedPreset) {
    setConfig(hydrateConfig(preset.config));
    notify(`Loaded preset "${preset.name}".`);
  }

  function handleDeletePreset(id: string) {
    const target = presets.find((p) => p.id === id);
    setPresets((prev) => prev.filter((p) => p.id !== id));
    if (target) {
      notify(`Deleted preset "${target.name}".`);
    }
  }

  async function handleDownloadZip() {
    if (hasBlockingErrors(issues)) {
      const firstError = issues.find((i) => i.severity === 'error');
      setActiveView('export');
      if (firstError) {
        setRailTab(firstError.tab);
      }
      notify('Fix configuration errors before downloading.', 'error');
      return;
    }

    setIsDownloading(true);
    try {
      const result = await downloadRepositoryZip(config.repoName, files);
      notify(
        `Downloaded ${result.zipName} (${files.length} files, ${formatBytes(result.totalBytes)}).`
      );
    } catch {
      notify('Could not assemble ZIP archive. Please try again.', 'error');
    } finally {
      setIsDownloading(false);
    }
  }

  function handleJumpToTab(tab: RailTab) {
    setRailTab(tab);
    setActiveView(tab === 'selectors' ? 'selectors' : 'configure');
  }

  function handleInspectFile(path: string) {
    setSelectedPath(path);
    setActiveView('preview');
  }

  return (
    <div className="h-dvh flex flex-col bg-white text-[#222222] overflow-hidden">
      <TopBar
        activeView={activeView}
        onSelectView={handleSelectView}
        onDownloadZip={handleDownloadZip}
        isDownloading={isDownloading}
        errorCount={errorCount}
      />

      {/* Compact mobile section switcher */}
      <nav
        aria-label="Mobile sections"
        className="flex sm:hidden items-center border-b border-[#EBEBEB] bg-white px-2 shrink-0"
      >
        {([
          { id: 'configure', label: 'Configure' },
          { id: 'selectors', label: 'Extraction' },
          { id: 'preview', label: 'Preview' },
          { id: 'export', label: 'Export' },
        ] as Array<{ id: StudioView; label: string }>).map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 ${
                isActive
                  ? 'border-[#222222] text-[#222222]'
                  : 'border-transparent text-[#6A6A6A]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {activeView === 'export' ? (
        <div className="flex-1 min-h-0">
          <ExportView
            config={config}
            files={files}
            totalBytes={totalBytes}
            issues={issues}
            onDownloadZip={handleDownloadZip}
            isDownloading={isDownloading}
            onJumpToTab={handleJumpToTab}
            onInspectFile={handleInspectFile}
            onNotify={(msg) => notify(msg)}
          />
        </div>
      ) : (
        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[360px_264px_1fr] xl:grid-cols-[380px_280px_1fr] overflow-hidden">
          <div
            className={`${
              activeView === 'preview' ? 'hidden lg:block' : 'block'
            } min-h-0 h-full overflow-hidden`}
          >
            <ConfigRail
              config={config}
              activeTab={railTab}
              onTabChange={handleRailTabChange}
              onChange={setConfig}
              issues={issues}
              presets={presets}
              onSavePreset={handleSavePreset}
              onLoadPreset={handleLoadPreset}
              onDeletePreset={handleDeletePreset}
            />
          </div>

          <div className="hidden lg:block min-h-0 h-full overflow-hidden">
            <FileNavigator
              files={files}
              selectedPath={activeFile.path}
              onSelectFile={setSelectedPath}
              filter={fileFilter}
              onFilterChange={setFileFilter}
              totalBytes={totalBytes}
            />
          </div>

          <div
            className={`${
              activeView === 'preview' ? 'flex flex-col' : 'hidden lg:block'
            } min-h-0 h-full overflow-hidden min-w-0`}
          >
            {activeView === 'preview' && (
              <div className="lg:hidden border-b border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
                {files.map((file) => {
                  const selected = file.path === activeFile.path;
                  const shortName = file.path.split('/').pop() || file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`px-2.5 py-1.5 rounded-md font-mono text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'bg-white text-[#222222] shadow-sm border border-[#E5E5E5]'
                          : 'text-[#6A6A6A]'
                      }`}
                    >
                      {shortName}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex-1 min-h-0 h-full">
              <CodePreview
                file={activeFile}
                onNotify={(msg) => notify(msg)}
              />
            </div>
          </div>
        </main>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.14)] text-sm font-medium transition-opacity ${
            toast.tone === 'error'
              ? 'bg-[#C41A50] text-white'
              : 'bg-[#222222] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
