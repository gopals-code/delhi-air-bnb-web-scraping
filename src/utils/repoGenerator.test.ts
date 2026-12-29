import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_CONFIG,
  CITY_PRESETS,
  MODERN_FALLBACK_SELECTORS,
  cloneSelectors,
} from '../types/scraper';
import {
  generateRepositoryFiles,
  generateOriginalVideoScript,
  generateUploadedScript,
  generatePythonScraper,
  generateSelectorsJson,
  generateExtractionConfigJson,
  getGitCommands,
  escapePythonString,
  normalizeBaseFilename,
  normalizeScriptFilename,
} from './repoGenerator';
import { computeDatasetStats, parseCsv } from './csvParser';
import { validateConfig, hasBlockingErrors } from './validation';

const SAMPLE_CSV = fs.readFileSync('public/assets/aistudio/airbnb_delhi_88062676.csv', 'utf8');

test('default config uses deferred-json mode with zero blocking errors', () => {
  assert.equal(DEFAULT_CONFIG.extractionMode, 'deferred-json');
  const issues = validateConfig(DEFAULT_CONFIG);
  assert.equal(hasBlockingErrors(issues), false);
});

test('validation catches blank JSON paths in deferred-json mode', () => {
  const broken = {
    ...DEFAULT_CONFIG,
    jsonConfig: {
      ...DEFAULT_CONFIG.jsonConfig,
      scriptAttr: '',
      resultsPath: '   ',
    },
  };
  const issues = validateConfig(broken);
  assert.equal(hasBlockingErrors(issues), true);
  assert.ok(issues.some((i) => i.id === 'json-scriptAttr-empty'));
  assert.ok(issues.some((i) => i.id === 'json-resultsPath-empty'));
});

test('validation catches blank CSS selectors in legacy css-selectors mode', () => {
  const broken = {
    ...DEFAULT_CONFIG,
    extractionMode: 'css-selectors' as const,
    repoName: 'my bad repo',
    targetUrl: 'not-a-url',
    scriptFilename: '',
    outputFilename: '   ',
    maxPages: 0,
    unlimitedPages: false,
    selectors: {
      ...cloneSelectors(DEFAULT_CONFIG.selectors),
      name: {
        ...DEFAULT_CONFIG.selectors.name,
        value: '',
        tag: '123',
      },
    },
  };

  const issues = validateConfig(broken);
  assert.equal(hasBlockingErrors(issues), true);
  assert.ok(issues.some((i) => i.id === 'repo-name-invalid'));
  assert.ok(issues.some((i) => i.id === 'url-malformed'));
  assert.ok(issues.some((i) => i.id === 'script-filename-empty'));
  assert.ok(issues.some((i) => i.id === 'output-filename-empty'));
  assert.ok(issues.some((i) => i.id === 'max-pages-invalid'));
  assert.ok(issues.some((i) => i.id === 'selector-value-name'));
  assert.ok(issues.some((i) => i.id === 'selector-tag-name'));
});

test('default generated repository includes upgraded script, extraction config, original webscr, sample CSV, and gitignore exceptions', () => {
  const files = generateRepositoryFiles(DEFAULT_CONFIG, SAMPLE_CSV);
  const paths = files.map((f) => f.path);

  assert.ok(paths.includes('README.md'));
  assert.ok(paths.includes('webscr.py'));
  assert.ok(paths.includes('extraction_config.json'));
  assert.ok(paths.includes('webscr_original.py'));
  assert.ok(paths.includes('data/airbnb_delhi.csv'));
  assert.ok(paths.includes('requirements.txt'));
  assert.ok(paths.includes('.gitignore'));
  assert.ok(paths.includes('LICENSE'));
  assert.ok(paths.includes('.github/workflows/python-check.yml'));

  const gitignore = files.find((f) => f.path === '.gitignore')!.content;
  assert.ok(gitignore.includes('!extraction_config.json'));
  assert.ok(gitignore.includes('!data/airbnb_delhi.csv'));

  const readme = files.find((f) => f.path === 'README.md')!.content;
  assert.ok(readme.includes('270'));
  assert.ok(readme.includes('224'));
});

test('uploaded webscr_original.py matches attachment exactly', () => {
  const expected = fs.readFileSync('public/assets/aistudio/webscr_e4966450.py', 'utf8');
  const actual = generateUploadedScript();
  assert.equal(actual.trimEnd(), expected.replace(/\r\n/g, '\n').trimEnd());
});

test('RFC-4180 CSV parser computes exact stats on attached airbnb_delhi CSV', () => {
  const parsed = parseCsv(SAMPLE_CSV);
  assert.deepEqual(parsed.headers, ['Name', 'Prices', 'Stars and reviews', 'Description']);
  assert.equal(parsed.rows.length, 270);

  const stats = computeDatasetStats(parsed);
  assert.equal(stats.totalRows, 270);
  assert.equal(stats.uniqueRows, 224);
  assert.equal(stats.duplicateRows, 46);
  assert.equal(stats.missingPrices, 44);
  assert.equal(stats.newListings, 12);
  assert.equal(stats.embeddedNewlines, 2);
});

test('legacy CSS mode generates original video baseline and selectors.json', () => {
  const files = generateRepositoryFiles({
    ...DEFAULT_CONFIG,
    extractionMode: 'css-selectors',
    scriptFilename: 'scraper.py',
    includeUploadedScript: false,
    includeOriginalVideoScript: true,
    includeSampleDataset: false,
  });
  const paths = files.map((f) => f.path);

  assert.ok(paths.includes('scraper.py'));
  assert.ok(paths.includes('selectors.json'));
  assert.ok(paths.includes('project2_original.py'));
  assert.equal(paths.includes('data/airbnb_delhi.csv'), false);

  const original = generateOriginalVideoScript();
  assert.ok(original.includes('t1jojoys dir dir-ltr'));
  assert.ok(original.includes('df.to_csv("airbnb_delhi.csv")'));
});

test('deferred-json scraper reflects city preset, max pages, deduplication, and UTF-8 BOM + JSON export', () => {
  const goa = CITY_PRESETS.find((c) => c.id === 'goa')!;
  const py = generatePythonScraper({
    ...DEFAULT_CONFIG,
    targetUrl: goa.url,
    outputFilename: 'goa_stays.csv',
    exportFormat: 'both',
    maxPages: 5,
    unlimitedPages: false,
    utf8Bom: true,
    dropIndex: true,
    deduplicateRows: true,
    cleanWhitespace: true,
  });

  assert.ok(py.includes(goa.url));
  assert.ok(py.includes('DEFAULT_OUTPUT = "goa_stays"'));
  assert.ok(py.includes('DEFAULT_MAX_PAGES = 5'));
  assert.ok(py.includes('DEDUPLICATE_DEFAULT = True'));
  assert.ok(py.includes('CLEAN_WHITESPACE_DEFAULT = True'));
  assert.ok(py.includes('encoding="utf-8-sig"'));
  assert.ok(py.includes('index=False'));
  assert.ok(py.includes('json.dump(records'));
});

test('extraction_config.json and selectors.json serialize valid JSON', () => {
  const ext = JSON.parse(generateExtractionConfigJson(DEFAULT_CONFIG));
  assert.equal(ext.script_attr, 'data-deferred-state-0');
  assert.equal(ext.fields.title, 'title');

  const sel = JSON.parse(
    generateSelectorsJson({
      ...DEFAULT_CONFIG,
      selectors: cloneSelectors(MODERN_FALLBACK_SELECTORS),
    })
  );
  assert.equal(sel.name.attr, 'data-testid');
});

test('string escaping, filename helpers, and git commands handle edge cases', () => {
  assert.equal(escapePythonString('a"b\\c\nd'), 'a\\"b\\\\c\\nd');
  assert.equal(normalizeBaseFilename('my_data.csv', 'fallback'), 'my_data');
  assert.equal(normalizeBaseFilename('   ', 'fallback'), 'fallback');
  assert.equal(normalizeScriptFilename('collect'), 'collect.py');
  assert.equal(normalizeScriptFilename('collect.py'), 'collect.py');

  const steps = getGitCommands({
    ...DEFAULT_CONFIG,
    repoName: 'goa-airbnb-data',
    githubUsername: 'octocat',
  });
  assert.equal(steps.length, 3);
  assert.ok(steps[0].command.includes('goa-airbnb-data.zip'));
  assert.ok(steps[2].command.includes('https://github.com/octocat/goa-airbnb-data.git'));
});
