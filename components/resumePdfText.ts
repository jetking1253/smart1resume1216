const CJK_CHARACTER = /[\u2e80-\u2fff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const OPENING_PUNCTUATION = new Set(['\u2018', '\u201c', '\u3008', '\u300a', '\u300c', '\u300e', '\u3010', '\uff08']);
const CLOSING_PUNCTUATION = new Set([
  '\u2019',
  '\u201d',
  '\u3001',
  '\u3002',
  '\u3009',
  '\u300b',
  '\u300d',
  '\u300f',
  '\u3011',
  '\uff01',
  '\uff09',
  '\uff0c',
  '\uff1a',
  '\uff1b',
  '\uff1f',
]);
const NARROW_ASCII_CHARACTER = new Set(Array.from(".,:;!?()[]{}'\"/\\-"));

const tokenizePdfLine = (value: string) => {
  const tokens: string[] = [];
  let latinRun = '';
  const characters = Array.from(value);
  const flushLatinRun = () => {
    if (!latinRun) return;
    tokens.push(latinRun);
    latinRun = '';
  };

  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index];

    if (/\s/.test(character)) {
      flushLatinRun();
      if (tokens.at(-1) !== ' ') tokens.push(' ');
      continue;
    }

    if (OPENING_PUNCTUATION.has(character)) {
      flushLatinRun();
      const next = characters[index + 1];
      if (next && CJK_CHARACTER.test(next)) {
        tokens.push(`${character}${next}`);
        index += 1;
      } else {
        latinRun = character;
      }
      continue;
    }

    if (CJK_CHARACTER.test(character)) {
      flushLatinRun();
      const next = characters[index + 1];
      if (next && CLOSING_PUNCTUATION.has(next)) {
        tokens.push(`${character}${next}`);
        index += 1;
      } else {
        tokens.push(character);
      }
      continue;
    }

    if (CLOSING_PUNCTUATION.has(character)) {
      flushLatinRun();
      const lastIndex = tokens.length - 1;
      if (lastIndex >= 0 && tokens[lastIndex] !== ' ') tokens[lastIndex] += character;
      else tokens.push(character);
      continue;
    }

    latinRun += character;
  }

  flushLatinRun();
  return tokens;
};

const pdfTextUnits = (value: string) =>
  Array.from(value).reduce((total, character) => {
    if (CJK_CHARACTER.test(character)) return total + 1;
    if (/\s/.test(character)) return total + 0.34;
    if (/[A-Z0-9]/.test(character)) return total + 0.62;
    if (/[a-z]/.test(character)) return total + 0.52;
    if (NARROW_ASCII_CHARACTER.has(character)) return total + 0.34;
    return total + 0.72;
  }, 0);

const splitOversizedToken = (token: string, maxUnits: number) => {
  const chunks: string[] = [];
  let chunk = '';
  let units = 0;

  Array.from(token).forEach((character) => {
    const characterUnits = pdfTextUnits(character);
    if (chunk && units + characterUnits > maxUnits) {
      chunks.push(chunk);
      chunk = '';
      units = 0;
    }
    chunk += character;
    units += characterUnits;
  });

  if (chunk) chunks.push(chunk);
  return chunks;
};

const wrapPdfLine = (value: string, maxUnits: number) => {
  const lines: string[] = [];
  let current = '';
  let currentUnits = 0;

  tokenizePdfLine(value).forEach((token) => {
    if (token === ' ') {
      if (current && !current.endsWith(' ')) {
        current += token;
        currentUnits += pdfTextUnits(token);
      }
      return;
    }

    const tokenParts = pdfTextUnits(token) > maxUnits ? splitOversizedToken(token, maxUnits) : [token];
    tokenParts.forEach((part) => {
      const partUnits = pdfTextUnits(part);
      if (current.trim() && currentUnits + partUnits > maxUnits) {
        lines.push(current.trimEnd());
        current = '';
        currentUnits = 0;
      }
      current += part;
      currentUnits += partUnits;
    });
  });

  if (current.trim()) lines.push(current.trimEnd());
  return lines.join('\n');
};

export const wrapResumePdfText = (value: string, maxUnits: number) =>
  value
    .split(/\r?\n/)
    .map((line) => wrapPdfLine(line, maxUnits))
    .join('\n');
