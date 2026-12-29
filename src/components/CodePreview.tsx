import { useMemo, useState } from 'react';
import { Check, Copy, Download, WrapText } from 'lucide-react';
import { GeneratedFile } from '../types/scraper';
import { tokenizeFile } from '../utils/highlight';
import { formatBytes } from '../utils/repoGenerator';
import { downloadSingleFile } from '../utils/zipExport';
import { MarkdownView } from './MarkdownView';
import { CsvPreview } from './CsvPreview';

interface CodePreviewProps {
  file: GeneratedFile;
  onNotify: (message: string) => void;
}

const TOKEN_CLASS: Record<string, string> = {
  kw: 'tok-kw',
  str: 'tok-str',
  com: 'tok-com',
  num: 'tok-num',
  fn: 'tok-fn',
  key: 'tok-key',
  punct: 'tok-punct',
  head: 'tok-head',
};

const LANGUAGE_LABEL: Record<GeneratedFile['language'], string> = {
  python: 'Python',
  markdown: 'Markdown',
  json: 'JSON',
  yaml: 'YAML',
  text: 'Plain text',
  gitignore: 'Git ignore',
  csv: 'CSV dataset',
};

export function CodePreview({ file, onNotify }: CodePreviewProps) {
  const [copied, setCopied] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [richMode, setRichMode] = useState(true);

  const isMarkdown = file.language === 'markdown';
  const isCsv = file.language === 'csv';
  const hasRichView = isMarkdown || isCsv;
  const showRich = hasRichView && richMode;

  const tokenizedLines = useMemo(
    () => (showRich ? [] : tokenizeFile(file.content, file.language)),
    [file.content, file.language, showRich]
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      onNotify(`Copied ${file.path} to clipboard.`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access was unavailable.');
    }
  }

  return (
    <section
      aria-label={`Preview of ${file.path}`}
      className="flex flex-col h-full min-h-0 min-w-0 bg-white"
    >
      <div className="px-4 md:px-6 py-3 border-b border-[#EBEBEB] flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
        <div className="min-w-0">
          <div className="font-mono text-sm font-semibold text-[#222222] truncate">
            {file.path}
          </div>
          <div className="text-xs text-[#6A6A6A] tabular-nums mt-0.5 flex items-center gap-1.5">
            <span>{LANGUAGE_LABEL[file.language]}</span>
            <span aria-hidden="true">·</span>
            <span>{file.lines} lines</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(file.bytes)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasRichView && (
            <div
              role="group"
              aria-label="File display mode"
              className="flex items-center gap-1 p-1 rounded-lg bg-[#F7F7F7] border border-[#EBEBEB]"
            >
              <button
                type="button"
                onClick={() => setRichMode(true)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  richMode
                    ? 'bg-white text-[#222222] shadow-sm'
                    : 'text-[#6A6A6A] hover:text-[#222222]'
                }`}
              >
                {isCsv ? 'Table' : 'Rendered'}
              </button>
              <button
                type="button"
                onClick={() => setRichMode(false)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  !richMode
                    ? 'bg-white text-[#222222] shadow-sm'
                    : 'text-[#6A6A6A] hover:text-[#222222]'
                }`}
              >
                Raw
              </button>
            </div>
          )}

          {!showRich && (
            <button
              type="button"
              onClick={() => setWrapLines((prev) => !prev)}
              aria-pressed={wrapLines}
              aria-label="Toggle word wrap"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                wrapLines
                  ? 'border-[#222222] bg-[#F7F7F7] text-[#222222]'
                  : 'border-[#DDDDDD] bg-white text-[#4A4A4A] hover:bg-[#F7F7F7]'
              }`}
            >
              <WrapText className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Wrap</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#0B6E4F]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadSingleFile(file);
              onNotify(`Downloaded ${file.path}.`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDDDDD] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Save file</span>
          </button>
        </div>
      </div>

      <div className={`flex-1 min-h-0 ${isCsv && showRich ? 'overflow-hidden' : 'overflow-auto studio-scroll'}`}>
        {isCsv && showRich ? (
          <CsvPreview content={file.content} />
        ) : isMarkdown && showRich ? (
          <MarkdownView content={file.content} />
        ) : (
          <div className="py-4 font-mono text-[13px] leading-[1.65] min-w-0">
            <table className="w-full border-collapse">
              <tbody>
                {tokenizedLines.map((tokens, lineIdx) => (
                  <tr
                    key={lineIdx}
                    className="hover:bg-[#FAF9F8] transition-colors duration-75"
                  >
                    <td
                      aria-hidden="true"
                      className="select-none text-right align-top pl-4 pr-4 py-0 text-[#A3A3A3] tabular-nums w-12 shrink-0"
                    >
                      {lineIdx + 1}
                    </td>
                    <td
                      className={`pr-6 py-0 text-[#222222] ${
                        wrapLines
                          ? 'whitespace-pre-wrap break-words'
                          : 'whitespace-pre'
                      }`}
                    >
                      {tokens.length === 0
                        ? '\u00A0'
                        : tokens.map((tok, tokIdx) =>
                            tok.kind === 'plain' ? (
                              <span key={tokIdx}>{tok.text}</span>
                            ) : (
                              <span key={tokIdx} className={TOKEN_CLASS[tok.kind]}>
                                {tok.text}
                              </span>
                            )
                          )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
