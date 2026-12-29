import { ScraperConfig, ScraperSelectors, ValidationIssue } from '../types/scraper';

const REPO_NAME_RE = /^[a-zA-Z0-9._-]+$/;
const HTML_TAG_RE = /^[a-zA-Z][a-zA-Z0-9-]*$/;

export function validateConfig(config: ScraperConfig): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const repoName = config.repoName.trim();
  if (!repoName) {
    issues.push({
      id: 'repo-name-empty',
      severity: 'error',
      field: 'repoName',
      tab: 'project',
      message: 'Repository name is required.',
      fixHint: 'Use letters, numbers, hyphens, dots, or underscores (e.g. airbnb-delhi-scraper).',
    });
  } else if (!REPO_NAME_RE.test(repoName)) {
    issues.push({
      id: 'repo-name-invalid',
      severity: 'error',
      field: 'repoName',
      tab: 'project',
      message: 'Repository name contains spaces or unsupported characters.',
      fixHint: 'Replace spaces with hyphens so the ZIP folder and GitHub URL work cleanly.',
    });
  }

  const username = config.githubUsername.trim();
  if (!username || username === 'your-username') {
    issues.push({
      id: 'github-username-placeholder',
      severity: 'warning',
      field: 'githubUsername',
      tab: 'project',
      message: 'GitHub username is still using the default placeholder.',
      fixHint: 'Set your real GitHub handle so README clone URLs and git remote commands are ready to paste.',
    });
  }

  const scriptName = config.scriptFilename.trim();
  if (!scriptName) {
    issues.push({
      id: 'script-filename-empty',
      severity: 'error',
      field: 'scriptFilename',
      tab: 'project',
      message: 'Python script filename is required.',
      fixHint: 'Enter a valid filename such as webscr.py or scraper.py.',
    });
  } else if (!/^[a-zA-Z0-9_-]+(\.py)?$/.test(scriptName)) {
    issues.push({
      id: 'script-filename-invalid',
      severity: 'error',
      field: 'scriptFilename',
      tab: 'project',
      message: 'Script filename should only contain letters, numbers, underscores, or hyphens.',
      fixHint: 'Avoid spaces or slashes in the Python filename.',
    });
  }

  const rawUrl = config.targetUrl.trim();
  if (!rawUrl) {
    issues.push({
      id: 'url-empty',
      severity: 'error',
      field: 'targetUrl',
      tab: 'project',
      message: 'Target Airbnb search URL is required.',
      fixHint: 'Choose a city preset or paste an Airbnb search results URL.',
    });
  } else {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        issues.push({
          id: 'url-protocol',
          severity: 'error',
          field: 'targetUrl',
          tab: 'project',
          message: 'Target URL must begin with https:// or http://.',
          fixHint: 'Copy the full address bar URL from Airbnb.',
        });
      } else if (!parsed.hostname.includes('airbnb.')) {
        issues.push({
          id: 'url-domain-warning',
          severity: 'warning',
          field: 'targetUrl',
          tab: 'project',
          message: 'Target URL does not appear to be an Airbnb domain.',
          fixHint: 'Make sure your extraction config matches the target site structure.',
        });
      }
    } catch {
      issues.push({
        id: 'url-malformed',
        severity: 'error',
        field: 'targetUrl',
        tab: 'project',
        message: 'Target URL is not a valid web address.',
        fixHint: 'Check for typos or missing https:// prefix.',
      });
    }
  }

  if (!config.outputFilename.trim()) {
    issues.push({
      id: 'output-filename-empty',
      severity: 'error',
      field: 'outputFilename',
      tab: 'output',
      message: 'Output dataset filename is required.',
      fixHint: 'Provide a base name like airbnb_delhi (extensions are added automatically).',
    });
  }

  if (!config.unlimitedPages && (!Number.isFinite(config.maxPages) || config.maxPages < 1)) {
    issues.push({
      id: 'max-pages-invalid',
      severity: 'error',
      field: 'maxPages',
      tab: 'output',
      message: 'Max pages must be at least 1.',
      fixHint: 'Set a positive page cap or enable All cursor pages.',
    });
  }

  if (config.requestDelaySeconds === 0) {
    issues.push({
      id: 'delay-zero-warning',
      severity: 'warning',
      field: 'requestDelaySeconds',
      tab: 'output',
      message: 'Request delay is set to 0 seconds.',
      fixHint: 'A 1–2 second delay reduces the chance of rate limiting or blocked responses.',
    });
  }

  if (config.extractionMode === 'deferred-json') {
    const requiredJsonFields: Array<{ key: keyof ScraperConfig['jsonConfig']; label: string }> = [
      { key: 'scriptAttr', label: 'Script attribute' },
      { key: 'resultsPath', label: 'Results JSON path' },
      { key: 'cursorsPath', label: 'Pagination cursors path' },
      { key: 'itemsKey', label: 'Search results key' },
      { key: 'titleKey', label: 'Title key' },
      { key: 'pricePath', label: 'Price path' },
      { key: 'reviewsKey', label: 'Reviews key' },
      { key: 'descriptionKey', label: 'Description key' },
    ];
    for (const item of requiredJsonFields) {
      if (!config.jsonConfig[item.key].trim()) {
        issues.push({
          id: `json-${item.key}-empty`,
          severity: 'error',
          field: `jsonConfig.${item.key}`,
          tab: 'selectors',
          message: `${item.label} cannot be empty.`,
          fixHint: 'Enter a valid dotted path/key or reset to the uploaded webscr.py defaults.',
        });
      }
    }
  } else {
    const selectorKeys: Array<keyof ScraperSelectors> = [
      'name',
      'price',
      'reviews',
      'description',
      'nextPage',
    ];

    for (const key of selectorKeys) {
      const rule = config.selectors[key];
      if (!rule.tag.trim() || !HTML_TAG_RE.test(rule.tag.trim())) {
        issues.push({
          id: `selector-tag-${key}`,
          severity: 'error',
          field: `selectors.${key}.tag`,
          tab: 'selectors',
          message: `${rule.label} HTML tag is invalid or empty.`,
          fixHint: 'Use a standard tag name such as div, span, h3, or a.',
        });
      }
      if (!rule.value.trim()) {
        issues.push({
          id: `selector-value-${key}`,
          severity: 'error',
          field: `selectors.${key}.value`,
          tab: 'selectors',
          message: `${rule.label} selector value cannot be empty.`,
          fixHint: 'Enter a matching attribute value or reset to the tutorial defaults.',
        });
      }
    }
  }

  return issues;
}

export function hasBlockingErrors(issues: ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === 'error');
}
