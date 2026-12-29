export type LicenseType = 'MIT' | 'Apache-2.0' | 'GPL-3.0' | 'Unlicense';

export type ExportFormat = 'csv' | 'json' | 'both';

export type ExtractionMode = 'deferred-json' | 'css-selectors';

export type SelectorAttrType = 'class' | 'data-testid' | 'aria-label' | 'id';

export type StudioView = 'configure' | 'selectors' | 'preview' | 'export';

export type RailTab = 'project' | 'selectors' | 'output';

export interface SelectorRule {
  tag: string;
  attr: SelectorAttrType;
  value: string;
  label: string;
  columnName: string;
  hint: string;
}

export interface ScraperSelectors {
  name: SelectorRule;
  price: SelectorRule;
  reviews: SelectorRule;
  description: SelectorRule;
  nextPage: SelectorRule;
}

export interface JsonExtractionConfig {
  scriptAttr: string;
  resultsPath: string;
  cursorsPath: string;
  itemsKey: string;
  titleKey: string;
  pricePath: string;
  reviewsKey: string;
  descriptionKey: string;
}

export interface ScraperConfig {
  repoName: string;
  githubUsername: string;
  description: string;
  license: LicenseType;
  licenseYear: number;
  extractionMode: ExtractionMode;
  scriptFilename: string;
  cityPresetId: string;
  targetUrl: string;
  unlimitedPages: boolean;
  maxPages: number;
  outputFilename: string;
  exportFormat: ExportFormat;
  utf8Bom: boolean;
  dropIndex: boolean;
  includeUserAgent: boolean;
  deduplicateRows: boolean;
  cleanWhitespace: boolean;
  requestDelaySeconds: number;
  requestTimeoutSeconds: number;
  safeAlignment: boolean;
  includeSampleDataset: boolean;
  includeUploadedScript: boolean;
  includeOriginalVideoScript: boolean;
  includeGitHubAction: boolean;
  jsonConfig: JsonExtractionConfig;
  selectors: ScraperSelectors;
}

export interface GeneratedFile {
  path: string;
  language: 'python' | 'markdown' | 'json' | 'yaml' | 'text' | 'gitignore' | 'csv';
  content: string;
  bytes: number;
  lines: number;
  summary: string;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  field: string;
  tab: RailTab;
  message: string;
  fixHint: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  savedAt: string;
  config: ScraperConfig;
}

export interface CityPreset {
  id: string;
  label: string;
  url: string;
  outputSlug: string;
}

export const VIDEO_TUTORIAL_URL = 'https://youtu.be/P1BtA5C6pLM';
export const SAMPLE_CSV_URL = '/assets/aistudio/airbnb_delhi_88062676.csv';

export const CITY_PRESETS: CityPreset[] = [
  {
    id: 'new-delhi',
    label: 'New Delhi',
    url: 'https://www.airbnb.co.in/s/New-Delhi--India/homes',
    outputSlug: 'airbnb_delhi',
  },
  {
    id: 'goa',
    label: 'Goa',
    url: 'https://www.airbnb.co.in/s/Goa--India/homes',
    outputSlug: 'airbnb_goa',
  },
  {
    id: 'mumbai',
    label: 'Mumbai',
    url: 'https://www.airbnb.co.in/s/Mumbai--India/homes',
    outputSlug: 'airbnb_mumbai',
  },
  {
    id: 'bengaluru',
    label: 'Bengaluru',
    url: 'https://www.airbnb.co.in/s/Bengaluru--India/homes',
    outputSlug: 'airbnb_bengaluru',
  },
];

export const DEFAULT_JSON_CONFIG: JsonExtractionConfig = {
  scriptAttr: 'data-deferred-state-0',
  resultsPath: 'niobeClientData.0.1.data.presentation.staysSearch.results',
  cursorsPath: 'paginationInfo.pageCursors',
  itemsKey: 'searchResults',
  titleKey: 'title',
  pricePath: 'structuredDisplayPrice.primaryLine.price',
  reviewsKey: 'avgRatingLocalized',
  descriptionKey: 'subtitle',
};

export const VIDEO_DEFAULT_SELECTORS: ScraperSelectors = {
  name: {
    tag: 'div',
    attr: 'class',
    value: 't1jojoys dir dir-ltr',
    label: 'Listing name',
    columnName: 'Name',
    hint: 'Primary property title shown on each search result card.',
  },
  price: {
    tag: 'div',
    attr: 'class',
    value: '_1jo4hgw',
    label: 'Price',
    columnName: 'Prices',
    hint: 'Nightly or total price container inside each listing card.',
  },
  reviews: {
    tag: 'span',
    attr: 'class',
    value: 't5eq1io r4a59j5 dir dir-ltr',
    label: 'Stars and reviews',
    columnName: 'Stars and reviews',
    hint: 'Final selector used in the tutorial after debugging empty review lists.',
  },
  description: {
    tag: 'div',
    attr: 'class',
    value: 'n1v28t5c s1cjsi4j dir dir-ltr',
    label: 'Description',
    columnName: 'Description',
    hint: 'Short subtitle or listing highlight line underneath the title.',
  },
  nextPage: {
    tag: 'a',
    attr: 'aria-label',
    value: 'Next',
    label: 'Next page link',
    columnName: 'Next',
    hint: 'Pagination anchor whose href advances the scraper to the next page.',
  },
};

export const MODERN_FALLBACK_SELECTORS: ScraperSelectors = {
  name: {
    tag: 'div',
    attr: 'data-testid',
    value: 'listing-card-title',
    label: 'Listing name',
    columnName: 'Name',
    hint: 'Semantic test ID often more resilient than hashed class names.',
  },
  price: {
    tag: 'div',
    attr: 'data-testid',
    value: 'price-availability-row',
    label: 'Price',
    columnName: 'Prices',
    hint: 'Pricing row test ID container on modern Airbnb listing cards.',
  },
  reviews: {
    tag: 'span',
    attr: 'aria-label',
    value: 'out of 5 average rating',
    label: 'Stars and reviews',
    columnName: 'Stars and reviews',
    hint: 'Partial or exact aria-label match — update after inspecting live HTML.',
  },
  description: {
    tag: 'div',
    attr: 'data-testid',
    value: 'listing-card-subtitle',
    label: 'Description',
    columnName: 'Description',
    hint: 'Listing subtitle test ID shown below the property heading.',
  },
  nextPage: {
    tag: 'a',
    attr: 'aria-label',
    value: 'Next',
    label: 'Next page link',
    columnName: 'Next',
    hint: 'Pagination anchor whose href advances the scraper to the next page.',
  },
};

export const cloneSelectors = (selectors: ScraperSelectors): ScraperSelectors => ({
  name: { ...selectors.name },
  price: { ...selectors.price },
  reviews: { ...selectors.reviews },
  description: { ...selectors.description },
  nextPage: { ...selectors.nextPage },
});

export const DEFAULT_CONFIG: ScraperConfig = {
  repoName: 'airbnb-delhi-scraper',
  githubUsername: 'your-username',
  description:
    'Python web scraper that extracts Airbnb New Delhi listings (name, price, stars/reviews, and description) from embedded deferred-state JSON with cursor pagination and clean CSV/JSON exports.',
  license: 'MIT',
  licenseYear: 2026,
  extractionMode: 'deferred-json',
  scriptFilename: 'webscr.py',
  cityPresetId: 'new-delhi',
  targetUrl: CITY_PRESETS[0].url,
  unlimitedPages: true,
  maxPages: 15,
  outputFilename: 'airbnb_delhi',
  exportFormat: 'csv',
  utf8Bom: true,
  dropIndex: true,
  includeUserAgent: true,
  deduplicateRows: true,
  cleanWhitespace: true,
  requestDelaySeconds: 1.5,
  requestTimeoutSeconds: 30,
  safeAlignment: true,
  includeSampleDataset: true,
  includeUploadedScript: true,
  includeOriginalVideoScript: false,
  includeGitHubAction: true,
  jsonConfig: { ...DEFAULT_JSON_CONFIG },
  selectors: cloneSelectors(VIDEO_DEFAULT_SELECTORS),
};
