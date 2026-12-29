import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
} from 'lucide-react';
import {
  GeneratedFile,
  RailTab,
  ScraperConfig,
  ValidationIssue,
} from '../types/scraper';
import { formatBytes, getGitCommands } from '../utils/repoGenerator';
import { hasBlockingErrors } from '../utils/validation';

interface ExportViewProps {
  config: ScraperConfig;
  files: GeneratedFile[];
  totalBytes: number;
  issues: ValidationIssue[];
  onDownloadZip: () => void;
  isDownloading: boolean;
  onJumpToTab: (tab: RailTab) => void;
  onInspectFile: (path: string) => void;
  onNotify: (message: string) => void;
}

export function ExportView({
  config,
  files,
  totalBytes,
  issues,
  onDownloadZip,
  isDownloading,
  onJumpToTab,
  onInspectFile,
  onNotify,
}: ExportViewProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const blocked = hasBlockingErrors(issues);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const commands = getGitCommands(config);
  const repoSlug = config.repoName.trim() || 'airbnb-scraper';

  async function copyCommand(command: string, index: number) {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedIdx(index);
      onNotify('Copied terminal command.');
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      onNotify('Clipboard access was unavailable.');
    }
  }

  return (
    <main className="h-full overflow-y-auto studio-scroll bg-white">
      <div className="max-w-5xl mx-auto px-6 py-10 md:py-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#EBEBEB]">
          <div>
            <p className="text-xs font-medium text-[#6A6A6A] mb-2">
              {blocked ? 'Action required before upload' : 'GitHub repository package'}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-[-0.03em] text-[#222222]">
              {blocked ? 'Fix configuration errors' : `Ready to publish ${repoSlug}`}
            </h1>
            <p className="text-[15px] text-[#6A6A6A] mt-2 max-w-[60ch] leading-relaxed">
              {blocked
                ? 'Resolve the highlighted configuration issues below so your generated Python script and repository URLs are valid.'
                : 'Download the ZIP archive, extract it locally, and run the three Git commands below to push your repository straight to GitHub.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isDownloading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isDownloading ? 'Packaging...' : `Download ${repoSlug}.zip`}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-8 border-b border-[#EBEBEB]">
          <div>
            <div className="text-xs text-[#6A6A6A]">Files included</div>
            <div className="font-display text-2xl font-bold text-[#222222] tabular-nums mt-1">
              {files.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6A6A6A]">Uncompressed size</div>
            <div className="font-display text-2xl font-bold text-[#222222] tabular-nums mt-1">
              {formatBytes(totalBytes)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6A6A6A]">Export format</div>
            <div className="font-display text-2xl font-bold text-[#222222] mt-1">
              {config.exportFormat === 'both'
                ? 'CSV + JSON'
                : config.exportFormat.toUpperCase()}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6A6A6A]">License</div>
            <div className="font-display text-2xl font-bold text-[#222222] mt-1">
              {config.license}
            </div>
          </div>
        </div>

        <section aria-labelledby="diagnostics-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="diagnostics-heading"
              className="font-display text-lg font-semibold text-[#222222]"
            >
              Pre-upload checks
            </h2>
            <span className="text-xs text-[#6A6A6A] tabular-nums">
              {errors.length} {errors.length === 1 ? 'error' : 'errors'} · {warnings.length}{' '}
              {warnings.length === 1 ? 'warning' : 'warnings'}
            </span>
          </div>

          {issues.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-[#F2FBF7] border border-[#CBEAD9] text-sm text-[#0B6E4F]">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                All URL, filename, pagination, and selector checks passed. Your repository bundle is ready for GitHub.
              </span>
            </div>
          ) : (
            <ul className="divide-y divide-[#EBEBEB] border border-[#EBEBEB] rounded-xl overflow-hidden">
              {issues.map((issue) => {
                const isErr = issue.severity === 'error';
                return (
                  <li
                    key={issue.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {isErr ? (
                        <AlertCircle
                          className="w-4 h-4 text-[#C41A50] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="w-4 h-4 text-[#9A4D00] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#222222]">
                          {issue.message}
                        </div>
                        <div className="text-xs text-[#6A6A6A] mt-0.5">
                          {issue.fixHint}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToTab(issue.tab)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#222222] hover:text-[#FF385C] whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      <span>Open {issue.tab}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="git-steps-heading" className="space-y-4">
          <h2
            id="git-steps-heading"
            className="font-display text-lg font-semibold text-[#222222]"
          >
            Push to GitHub
          </h2>

          <div className="space-y-4">
            {commands.map((step, idx) => (
              <div
                key={step.title}
                className="border border-[#EBEBEB] rounded-xl p-4 bg-white"
              >
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#222222]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#6A6A6A] mt-0.5">{step.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCommand(step.command, idx)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap shrink-0 transition-colors"
                  >
                    {copiedIdx === idx ? (
                      <Check className="w-3.5 h-3.5 text-[#0B6E4F]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-[#F7F7F7] font-mono text-xs text-[#222222] overflow-x-auto">
                  <code>{step.command}</code>
                </pre>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="manifest-heading" className="space-y-4">
          <h2
            id="manifest-heading"
            className="font-display text-lg font-semibold text-[#222222]"
          >
            Package contents
          </h2>
          <div className="border border-[#EBEBEB] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB]">
                <tr>
                  <th className="px-4 py-2.5 text-xs font-semibold text-[#222222]">
                    File
                  </th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-[#222222]">
                    Purpose
                  </th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-[#222222] text-right">
                    Lines
                  </th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-[#222222] text-right">
                    Size
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {files.map((file) => (
                  <tr
                    key={file.path}
                    className="hover:bg-[#FAF9F8] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectFile(file.path)}
                        className="text-[#222222] hover:text-[#FF385C] underline-offset-2 hover:underline"
                      >
                        {file.path}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6A6A6A]">
                      {file.summary}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#222222] text-right tabular-nums whitespace-nowrap">
                      {file.lines}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6A6A6A] text-right tabular-nums whitespace-nowrap">
                      {formatBytes(file.bytes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
