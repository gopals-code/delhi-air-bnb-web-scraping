import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  RotateCcw,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CITY_PRESETS,
  DEFAULT_JSON_CONFIG,
  ExportFormat,
  ExtractionMode,
  JsonExtractionConfig,
  LicenseType,
  MODERN_FALLBACK_SELECTORS,
  RailTab,
  SavedPreset,
  ScraperConfig,
  ScraperSelectors,
  SelectorAttrType,
  VIDEO_DEFAULT_SELECTORS,
  VIDEO_TUTORIAL_URL,
  ValidationIssue,
  cloneSelectors,
} from '../types/scraper';

interface ConfigRailProps {
  config: ScraperConfig;
  activeTab: RailTab;
  onTabChange: (tab: RailTab) => void;
  onChange: (updater: (prev: ScraperConfig) => ScraperConfig) => void;
  issues: ValidationIssue[];
  presets: SavedPreset[];
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
}

const SELECTOR_KEYS: Array<keyof ScraperSelectors> = [
  'name',
  'price',
  'reviews',
  'description',
  'nextPage',
];

const JSON_FIELD_SPECS: Array<{
  key: keyof JsonExtractionConfig;
  label: string;
  hint: string;
}> = [
  {
    key: 'scriptAttr',
    label: 'Embedded script attribute',
    hint: 'HTML attribute identifying the script tag containing initial listing JSON.',
  },
  {
    key: 'resultsPath',
    label: 'Results JSON path',
    hint: 'Dotted path inside the parsed state object to the staysSearch results dict.',
  },
  {
    key: 'cursorsPath',
    label: 'Pagination cursors path',
    hint: 'Dotted path inside results pointing to the list of page cursor tokens.',
  },
  {
    key: 'itemsKey',
    label: 'Listing array key',
    hint: 'Key holding the list of listing objects on each page.',
  },
  {
    key: 'titleKey',
    label: 'Name field key',
    hint: 'Maps to the Name column in the exported dataset.',
  },
  {
    key: 'pricePath',
    label: 'Price nested path',
    hint: 'Falls back to primaryLine.discountedPrice if empty.',
  },
  {
    key: 'reviewsKey',
    label: 'Stars & reviews key',
    hint: 'Maps to the Stars and reviews column.',
  },
  {
    key: 'descriptionKey',
    label: 'Description field key',
    hint: 'Maps to the Description column (subtitle on Airbnb).',
  },
];

const LICENSES: LicenseType[] = ['MIT', 'Apache-2.0', 'GPL-3.0', 'Unlicense'];
const ATTRS: SelectorAttrType[] = ['class', 'data-testid', 'aria-label', 'id'];

function FieldError({ issue }: { issue?: ValidationIssue }) {
  if (!issue) return null;
  const isError = issue.severity === 'error';
  return (
    <p
      className={`mt-1.5 flex items-start gap-1.5 text-xs leading-snug ${
        isError ? 'text-[#C41A50]' : 'text-[#9A4D00]'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span>{issue.message}</span>
    </p>
  );
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ id, label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-[#EBEBEB] last:border-b-0">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#222222] block cursor-pointer"
        >
          {label}
        </label>
        <p className="text-xs text-[#6A6A6A] mt-0.5 leading-relaxed">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors duration-150 mt-0.5 ${
          checked
            ? 'bg-[#222222] border-[#222222]'
            : 'bg-[#E5E5E5] border-[#D4D4D4]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-150 mt-[1px] ${
            checked ? 'translate-x-[21px]' : 'translate-x-[1px]'
          }`}
        />
      </button>
    </div>
  );
}

export function ConfigRail({
  config,
  activeTab,
  onTabChange,
  onChange,
  issues,
  presets,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: ConfigRailProps) {
  const [presetName, setPresetName] = useState('');

  const issueByField = (field: string) => issues.find((i) => i.field === field);
  const tabIssueCount = (tab: RailTab) =>
    issues.filter((i) => i.tab === tab && i.severity === 'error').length;

  function handlePresetSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = presetName.trim();
    if (!cleaned) return;
    onSavePreset(cleaned);
    setPresetName('');
  }

  return (
    <section
      aria-label="Scraper configuration"
      className="flex flex-col bg-white border-r border-[#EBEBEB] h-full min-h-0"
    >
      <div className="px-4 pt-4 pb-3 border-b border-[#EBEBEB] shrink-0">
        <div
          role="tablist"
          aria-label="Configuration sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F7F7F7]"
        >
          {([
            { id: 'project', label: 'Project' },
            { id: 'selectors', label: 'Extraction' },
            { id: 'output', label: 'Output' },
          ] as Array<{ id: RailTab; label: string }>).map((tab) => {
            const isActive = activeTab === tab.id;
            const errCount = tabIssueCount(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`py-2 px-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#6A6A6A] hover:text-[#222222]'
                }`}
              >
                <span>{tab.label}</span>
                {errCount > 0 && (
                  <span className="text-[11px] font-bold text-[#C41A50] tabular-nums">
                    ({errCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll px-5 py-5">
        {activeTab === 'project' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-[#222222]">
                Repository setup
              </h1>
              <p className="text-xs text-[#6A6A6A] mt-1 leading-relaxed">
                Configured from your uploaded <span className="font-mono text-[#222222]">webscr.py</span> and sample New Delhi dataset, with optional{' '}
                <a
                  href={VIDEO_TUTORIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#222222] underline underline-offset-2 hover:text-[#FF385C]"
                >
                  WsCube Tech tutorial
                </a>{' '}
                comparison.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="repo-name"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Repository name
                </label>
                <input
                  id="repo-name"
                  type="text"
                  value={config.repoName}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, repoName: e.target.value }))
                  }
                  placeholder="airbnb-delhi-scraper"
                  className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] placeholder:text-[#8C8C8C] focus:border-[#222222]"
                />
                <FieldError issue={issueByField('repoName')} />
              </div>

              <div>
                <label
                  htmlFor="github-username"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  GitHub username
                </label>
                <input
                  id="github-username"
                  type="text"
                  value={config.githubUsername}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      githubUsername: e.target.value,
                    }))
                  }
                  placeholder="your-username"
                  className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] focus:border-[#222222]"
                />
                <FieldError issue={issueByField('githubUsername')} />
              </div>

              <div>
                <label
                  htmlFor="script-filename"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Script filename
                </label>
                <input
                  id="script-filename"
                  type="text"
                  value={config.scriptFilename}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      scriptFilename: e.target.value,
                    }))
                  }
                  placeholder="webscr.py"
                  className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] focus:border-[#222222]"
                />
                <FieldError issue={issueByField('scriptFilename')} />
              </div>

              <div>
                <label
                  htmlFor="repo-description"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Short description
                </label>
                <textarea
                  id="repo-description"
                  rows={4}
                  value={config.description}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg border border-[#DDDDDD] bg-white text-xs leading-relaxed text-[#222222] focus:border-[#222222]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="license-select"
                    className="block text-xs font-semibold text-[#222222] mb-1.5"
                  >
                    License
                  </label>
                  <select
                    id="license-select"
                    value={config.license}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        license: e.target.value as LicenseType,
                      }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white text-xs font-medium text-[#222222] focus:border-[#222222]"
                  >
                    {LICENSES.map((lic) => (
                      <option key={lic} value={lic}>
                        {lic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="license-year"
                    className="block text-xs font-semibold text-[#222222] mb-1.5"
                  >
                    Copyright year
                  </label>
                  <input
                    id="license-year"
                    type="number"
                    min={2000}
                    max={2100}
                    value={config.licenseYear}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        licenseYear: Number(e.target.value) || 2026,
                      }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs tabular-nums text-[#222222] focus:border-[#222222]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#EBEBEB] space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#222222]">
                  Target Airbnb city
                </span>
                <span className="text-[11px] text-[#6A6A6A]">Preset or custom</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {CITY_PRESETS.map((city) => {
                  const selected = config.cityPresetId === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          cityPresetId: city.id,
                          targetUrl: city.url,
                          outputFilename: city.outputSlug,
                          repoName: prev.repoName.startsWith('airbnb-')
                            ? `airbnb-${city.id}-scraper`
                            : prev.repoName,
                        }))
                      }
                      aria-pressed={selected}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors whitespace-nowrap ${
                        selected
                          ? 'border-[#222222] bg-[#F7F7F7] text-[#222222]'
                          : 'border-[#DDDDDD] bg-white text-[#6A6A6A] hover:border-[#222222] hover:text-[#222222]'
                      }`}
                    >
                      {city.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="target-url"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Search results URL
                </label>
                <textarea
                  id="target-url"
                  rows={2}
                  value={config.targetUrl}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      cityPresetId: 'custom',
                      targetUrl: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DDDDDD] bg-white font-mono text-[11px] leading-relaxed text-[#222222] focus:border-[#222222] break-all"
                />
                <FieldError issue={issueByField('targetUrl')} />
              </div>
            </div>

            <div className="pt-5 border-t border-[#EBEBEB] space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[#222222]">
                  Saved presets
                </span>
                <span className="text-[11px] text-[#6A6A6A] tabular-nums">
                  {presets.length} stored locally
                </span>
              </div>

              <form onSubmit={handlePresetSubmit} className="flex gap-2">
                <label htmlFor="preset-name-input" className="sr-only">
                  Preset name
                </label>
                <input
                  id="preset-name-input"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name (e.g. Goa weekend)"
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#DDDDDD] bg-white text-xs text-[#222222] placeholder:text-[#8C8C8C] focus:border-[#222222]"
                />
                <button
                  type="submit"
                  disabled={!presetName.trim()}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#222222] bg-white text-xs font-semibold text-[#222222] hover:bg-[#F7F7F7] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Save
                </button>
              </form>

              {presets.length > 0 && (
                <ul className="divide-y divide-[#EBEBEB] border-t border-[#EBEBEB]">
                  {presets.map((preset) => (
                    <li
                      key={preset.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadPreset(preset)}
                        className="text-left min-w-0 flex-1 group"
                      >
                        <div className="text-xs font-medium text-[#222222] group-hover:text-[#FF385C] truncate transition-colors">
                          {preset.name}
                        </div>
                        <div className="text-[11px] text-[#6A6A6A] truncate font-mono">
                          {preset.config.repoName}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePreset(preset.id)}
                        aria-label={`Delete preset ${preset.name}`}
                        className="p-1.5 rounded-md text-[#6A6A6A] hover:text-[#C41A50] hover:bg-[#FFF1F3] transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeTab === 'selectors' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#222222]">
                Extraction strategy
              </h2>
              <p className="text-xs text-[#6A6A6A] mt-1 leading-relaxed">
                Choose your uploaded <span className="font-mono text-[#222222]">data-deferred-state-0</span> JSON parser or switch to legacy CSS selectors.
              </p>
            </div>

            <div
              role="group"
              aria-label="Extraction method"
              className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F7F7F7]"
            >
              {([
                { id: 'deferred-json', label: 'JSON state' },
                { id: 'css-selectors', label: 'CSS selectors' },
              ] as Array<{ id: ExtractionMode; label: string }>).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      extractionMode: mode.id,
                    }))
                  }
                  aria-pressed={config.extractionMode === mode.id}
                  className={`py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
                    config.extractionMode === mode.id
                      ? 'bg-white text-[#222222] shadow-sm'
                      : 'text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {config.extractionMode === 'deferred-json' ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      jsonConfig: { ...DEFAULT_JSON_CONFIG },
                    }))
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset to webscr.py defaults
                </button>

                <div className="divide-y divide-[#EBEBEB] border-t border-[#EBEBEB]">
                  {JSON_FIELD_SPECS.map((spec) => {
                    const err = issueByField(`jsonConfig.${spec.key}`);
                    return (
                      <div key={spec.key} className="py-3.5 space-y-1.5">
                        <label
                          htmlFor={`json-${spec.key}`}
                          className="block text-xs font-semibold text-[#222222]"
                        >
                          {spec.label}
                        </label>
                        <p className="text-[11px] text-[#6A6A6A] leading-snug">
                          {spec.hint}
                        </p>
                        <input
                          id={`json-${spec.key}`}
                          type="text"
                          value={config.jsonConfig[spec.key]}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              jsonConfig: {
                                ...prev.jsonConfig,
                                [spec.key]: e.target.value,
                              },
                            }))
                          }
                          className={`w-full h-9 px-3 rounded-lg border bg-white font-mono text-xs text-[#222222] focus:border-[#222222] ${
                            err ? 'border-[#C41A50]' : 'border-[#DDDDDD]'
                          }`}
                        />
                        <FieldError issue={err} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        selectors: cloneSelectors(VIDEO_DEFAULT_SELECTORS),
                      }))
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Video defaults
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        selectors: cloneSelectors(MODERN_FALLBACK_SELECTORS),
                      }))
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    data-testid preset
                  </button>
                </div>

                <div className="divide-y divide-[#EBEBEB] border-t border-[#EBEBEB]">
                  {SELECTOR_KEYS.map((key) => {
                    const rule = config.selectors[key];
                    const tagErr = issueByField(`selectors.${key}.tag`);
                    const valErr = issueByField(`selectors.${key}.value`);
                    return (
                      <div key={key} className="py-4 space-y-2.5">
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold text-[#222222]">
                              {rule.label}
                            </span>
                            {key !== 'nextPage' && (
                              <span className="text-[11px] font-mono text-[#6A6A6A]">
                                {rule.columnName}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6A6A6A] mt-0.5 leading-snug">
                            {rule.hint}
                          </p>
                        </div>

                        <div className="grid grid-cols-[76px_1fr] gap-2">
                          <div>
                            <label
                              htmlFor={`sel-tag-${key}`}
                              className="block text-[11px] font-medium text-[#6A6A6A] mb-1"
                            >
                              Tag
                            </label>
                            <input
                              id={`sel-tag-${key}`}
                              type="text"
                              value={rule.tag}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  selectors: {
                                    ...prev.selectors,
                                    [key]: { ...prev.selectors[key], tag: e.target.value },
                                  },
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] focus:border-[#222222]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`sel-attr-${key}`}
                              className="block text-[11px] font-medium text-[#6A6A6A] mb-1"
                            >
                              Attribute
                            </label>
                            <select
                              id={`sel-attr-${key}`}
                              value={rule.attr}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  selectors: {
                                    ...prev.selectors,
                                    [key]: {
                                      ...prev.selectors[key],
                                      attr: e.target.value as SelectorAttrType,
                                    },
                                  },
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] focus:border-[#222222]"
                            >
                              {ATTRS.map((attr) => (
                                <option key={attr} value={attr}>
                                  {attr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`sel-val-${key}`}
                            className="block text-[11px] font-medium text-[#6A6A6A] mb-1"
                          >
                            Selector value
                          </label>
                          <input
                            id={`sel-val-${key}`}
                            type="text"
                            value={rule.value}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                selectors: {
                                  ...prev.selectors,
                                  [key]: { ...prev.selectors[key], value: e.target.value },
                                },
                              }))
                            }
                            className={`w-full h-9 px-3 rounded-lg border bg-white font-mono text-xs text-[#222222] focus:border-[#222222] ${
                              valErr ? 'border-[#C41A50]' : 'border-[#DDDDDD]'
                            }`}
                          />
                          <FieldError issue={tagErr || valErr} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'output' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#222222]">
                Export & reliability
              </h2>
              <p className="text-xs text-[#6A6A6A] mt-1 leading-relaxed">
                Tune dataset cleanup fixes based on your captured 270-row CSV and select files for GitHub.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-[#222222] mb-2">
                  Dataset format
                </span>
                <div
                  role="group"
                  aria-label="Export format"
                  className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F7F7]"
                >
                  {([
                    { id: 'csv', label: 'CSV' },
                    { id: 'json', label: 'JSON' },
                    { id: 'both', label: 'Both' },
                  ] as Array<{ id: ExportFormat; label: string }>).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, exportFormat: opt.id }))
                      }
                      aria-pressed={config.exportFormat === opt.id}
                      className={`py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
                        config.exportFormat === opt.id
                          ? 'bg-white text-[#222222] shadow-sm'
                          : 'text-[#6A6A6A] hover:text-[#222222]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="output-filename"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Output base filename
                </label>
                <input
                  id="output-filename"
                  type="text"
                  value={config.outputFilename}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      outputFilename: e.target.value,
                    }))
                  }
                  placeholder="airbnb_delhi"
                  className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs text-[#222222] focus:border-[#222222]"
                />
                <p className="text-[11px] text-[#6A6A6A] mt-1 font-mono">
                  Writes{' '}
                  {config.exportFormat === 'both'
                    ? `${config.outputFilename || 'airbnb_delhi'}.csv & .json`
                    : `${config.outputFilename || 'airbnb_delhi'}.${config.exportFormat}`}
                </p>
                <FieldError issue={issueByField('outputFilename')} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="max-pages"
                    className="block text-xs font-semibold text-[#222222] mb-1.5"
                  >
                    Max pages
                  </label>
                  <input
                    id="max-pages"
                    type="number"
                    min={1}
                    max={100}
                    disabled={config.unlimitedPages}
                    value={config.maxPages}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        maxPages: Number(e.target.value),
                      }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs tabular-nums text-[#222222] disabled:bg-[#F7F7F7] disabled:text-[#8C8C8C] focus:border-[#222222]"
                  />
                  <FieldError issue={issueByField('maxPages')} />
                </div>

                <div>
                  <label
                    htmlFor="request-timeout"
                    className="block text-xs font-semibold text-[#222222] mb-1.5"
                  >
                    Timeout (sec)
                  </label>
                  <input
                    id="request-timeout"
                    type="number"
                    min={5}
                    max={120}
                    value={config.requestTimeoutSeconds}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        requestTimeoutSeconds: Math.max(5, Number(e.target.value) || 30),
                      }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#DDDDDD] bg-white font-mono text-xs tabular-nums text-[#222222] focus:border-[#222222]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="request-delay"
                    className="text-xs font-semibold text-[#222222]"
                  >
                    Delay between pages
                  </label>
                  <span className="font-mono text-xs text-[#222222] tabular-nums">
                    {config.requestDelaySeconds.toFixed(1)}s
                  </span>
                </div>
                <input
                  id="request-delay"
                  type="range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={config.requestDelaySeconds}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      requestDelaySeconds: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#FF385C]"
                />
                <FieldError issue={issueByField('requestDelaySeconds')} />
              </div>
            </div>

            <div className="pt-2 border-t border-[#EBEBEB]">
              <ToggleRow
                id="toggle-dedupe"
                label="Deduplicate listing rows"
                description="Removes duplicate rows across cursor pages (46 duplicates detected in your sample CSV)."
                checked={config.deduplicateRows}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, deduplicateRows: next }))
                }
              />
              <ToggleRow
                id="toggle-clean-newlines"
                label="Collapse embedded newlines"
                description="Strips stray line breaks inside descriptions (2 rows affected in your sample CSV)."
                checked={config.cleanWhitespace}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, cleanWhitespace: next }))
                }
              />
              <ToggleRow
                id="toggle-sample-dataset"
                label="Include sample CSV dataset"
                description="Bundles data/airbnb_delhi.csv (270 rows) and keeps it tracked in .gitignore."
                checked={config.includeSampleDataset}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, includeSampleDataset: next }))
                }
              />
              <ToggleRow
                id="toggle-uploaded-script"
                label="Bundle uploaded webscr_original.py"
                description="Includes your original attached script verbatim for side-by-side reference."
                checked={config.includeUploadedScript}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, includeUploadedScript: next }))
                }
              />
              <ToggleRow
                id="toggle-unlimited"
                label="Fetch all cursor pages"
                description="Uses every pageCursor returned by Airbnb rather than stopping at a fixed page cap."
                checked={config.unlimitedPages}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, unlimitedPages: next }))
                }
              />
              <ToggleRow
                id="toggle-utf8-bom"
                label="UTF-8 BOM for Excel"
                description="Uses utf-8-sig so ₹ opens cleanly in Microsoft Excel."
                checked={config.utf8Bom}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, utf8Bom: next }))
                }
              />
              <ToggleRow
                id="toggle-drop-index"
                label="Drop pandas index column"
                description="Exports index=False so column A begins with Name."
                checked={config.dropIndex}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, dropIndex: next }))
                }
              />
              <ToggleRow
                id="toggle-user-agent"
                label="Include browser User-Agent"
                description="Sends standard desktop request headers via requests.Session."
                checked={config.includeUserAgent}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, includeUserAgent: next }))
                }
              />
              {config.extractionMode === 'css-selectors' && (
                <ToggleRow
                  id="toggle-safe-alignment"
                  label="Pad mismatched columns"
                  description="Prevents pandas ValueError when a card is missing a price or review."
                  checked={config.safeAlignment}
                  onChange={(next) =>
                    onChange((prev) => ({ ...prev, safeAlignment: next }))
                  }
                />
              )}
              <ToggleRow
                id="toggle-original-script"
                label="Bundle legacy video script"
                description="Adds project2_original.py from the WsCube Tech video tutorial."
                checked={config.includeOriginalVideoScript}
                onChange={(next) =>
                  onChange((prev) => ({
                    ...prev,
                    includeOriginalVideoScript: next,
                  }))
                }
              />
              <ToggleRow
                id="toggle-github-action"
                label="GitHub Actions syntax check"
                description="Adds .github/workflows/python-check.yml to validate Python and JSON on push."
                checked={config.includeGitHubAction}
                onChange={(next) =>
                  onChange((prev) => ({ ...prev, includeGitHubAction: next }))
                }
              />
            </div>

            {issues.length === 0 && (
              <div className="flex items-center gap-2 text-xs text-[#0B6E4F] pt-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>All configuration checks look ready for GitHub export.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
