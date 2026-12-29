import { GeneratedFile } from '../types/scraper';

export type TokenKind = 'plain' | 'kw' | 'str' | 'com' | 'num' | 'fn' | 'key' | 'punct' | 'head';

export interface CodeToken {
  kind: TokenKind;
  text: string;
}

const PY_KEYWORDS = new Set([
  'import', 'from', 'as', 'def', 'return', 'if', 'elif', 'else', 'for', 'in',
  'while', 'try', 'except', 'finally', 'with', 'break', 'continue', 'pass',
  'raise', 'and', 'or', 'not', 'is', 'None', 'True', 'False', 'class',
]);

const PY_TOKEN_RE = /(#.*$)|("""|''')|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/gm;

function tokenizePythonLine(line: string, inTripleQuote: boolean): { tokens: CodeToken[]; inTripleQuote: boolean } {
  const tokens: CodeToken[] = [];
  if (inTripleQuote) {
    const closeIdx = line.indexOf('"""');
    if (closeIdx === -1) {
      return { tokens: [{ kind: 'str', text: line }], inTripleQuote: true };
    }
    const end = closeIdx + 3;
    tokens.push({ kind: 'str', text: line.slice(0, end) });
    const rest = tokenizePythonLine(line.slice(end), false);
    return { tokens: [...tokens, ...rest.tokens], inTripleQuote: rest.inTripleQuote };
  }

  const trimmed = line.trim();
  if (trimmed.startsWith('#')) {
    return { tokens: [{ kind: 'com', text: line }], inTripleQuote: false };
  }

  let lastIndex = 0;
  let openTriple = false;
  PY_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = PY_TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'plain', text: line.slice(lastIndex, match.index) });
    }
    const [full, comment, triple, str, num, ident] = match;
    if (comment) {
      tokens.push({ kind: 'com', text: full });
      lastIndex = match.index + full.length;
      break;
    } else if (triple) {
      const rest = line.slice(match.index + triple.length);
      const closePos = rest.indexOf(triple);
      if (closePos !== -1) {
        const end = match.index + triple.length + closePos + triple.length;
        tokens.push({ kind: 'str', text: line.slice(match.index, end) });
        PY_TOKEN_RE.lastIndex = end;
        lastIndex = end;
        continue;
      }
      tokens.push({ kind: 'str', text: line.slice(match.index) });
      openTriple = true;
      lastIndex = line.length;
      break;
    } else if (str) {
      tokens.push({ kind: 'str', text: full });
    } else if (num) {
      tokens.push({ kind: 'num', text: full });
    } else if (ident) {
      const nextChar = line[match.index + full.length];
      if (PY_KEYWORDS.has(ident)) {
        tokens.push({ kind: 'kw', text: full });
      } else if (nextChar === '(') {
        tokens.push({ kind: 'fn', text: full });
      } else {
        tokens.push({ kind: 'plain', text: full });
      }
    }
    lastIndex = match.index + full.length;
  }

  if (lastIndex < line.length && !openTriple) {
    tokens.push({ kind: 'plain', text: line.slice(lastIndex) });
  }

  return { tokens, inTripleQuote: openTriple };
}

function tokenizeJsonLine(line: string): CodeToken[] {
  const m = line.match(/^(\s*)("(?:\\.|[^"\\])*")(\s*:\s*)(.*)$/);
  if (!m) {
    const strOnly = line.match(/^(\s*)("(?:\\.|[^"\\])*")(\s*,?\s*)$/);
    if (strOnly) {
      return [
        { kind: 'plain', text: strOnly[1] },
        { kind: 'str', text: strOnly[2] },
        { kind: 'punct', text: strOnly[3] },
      ];
    }
    return [{ kind: 'plain', text: line }];
  }
  const [, indent, key, colon, value] = m;
  const valTrim = value.replace(/,\s*$/, '');
  const comma = value.slice(valTrim.length);
  let valKind: TokenKind = 'plain';
  if (/^".*"$/.test(valTrim)) valKind = 'str';
  else if (/^-?\d+(\.\d+)?$/.test(valTrim)) valKind = 'num';
  else if (/^(true|false|null)$/.test(valTrim)) valKind = 'kw';

  return [
    { kind: 'plain', text: indent },
    { kind: 'key', text: key },
    { kind: 'punct', text: colon },
    { kind: valKind, text: valTrim },
    { kind: 'punct', text: comma },
  ];
}

function tokenizeYamlLine(line: string): CodeToken[] {
  if (line.trim().startsWith('#')) {
    return [{ kind: 'com', text: line }];
  }
  const m = line.match(/^(\s*-?\s*)([A-Za-z0-9_.-]+)(:\s*)(.*)$/);
  if (!m) {
    return [{ kind: 'plain', text: line }];
  }
  const [, prefix, key, colon, val] = m;
  const valKind: TokenKind = /^["'].*["']$/.test(val.trim())
    ? 'str'
    : /^(true|false)$/.test(val.trim())
      ? 'kw'
      : 'plain';
  return [
    { kind: 'plain', text: prefix },
    { kind: 'key', text: key },
    { kind: 'punct', text: colon },
    { kind: valKind, text: val },
  ];
}

function tokenizeMarkdownLine(line: string): CodeToken[] {
  if (/^#{1,6}\s/.test(line)) {
    return [{ kind: 'head', text: line }];
  }
  if (line.trim().startsWith('```')) {
    return [{ kind: 'kw', text: line }];
  }
  if (line.trim().startsWith('|')) {
    return [{ kind: 'punct', text: line }];
  }
  return [{ kind: 'plain', text: line }];
}

export function tokenizeFile(content: string, language: GeneratedFile['language']): CodeToken[][] {
  const lines = content.replace(/\n$/, '').split('\n');
  let inTripleQuote = false;

  return lines.map((line) => {
    switch (language) {
      case 'python': {
        const result = tokenizePythonLine(line, inTripleQuote);
        inTripleQuote = result.inTripleQuote;
        return result.tokens;
      }
      case 'json':
        return tokenizeJsonLine(line);
      case 'yaml':
        return tokenizeYamlLine(line);
      case 'markdown':
        return tokenizeMarkdownLine(line);
      case 'gitignore':
        return line.trim().startsWith('#')
          ? [{ kind: 'com', text: line }]
          : line.trim().startsWith('!')
            ? [{ kind: 'str', text: line }]
            : [{ kind: 'plain', text: line }];
      case 'csv':
        return [{ kind: 'plain', text: line }];
      default:
        return [{ kind: 'plain', text: line }];
    }
  });
}
