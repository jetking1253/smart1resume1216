import { describe, expect, it } from 'vitest';
import { wrapResumePdfText } from './resumePdfText';

describe('resume PDF line breaking', () => {
  it('keeps short English text intact', () => {
    expect(wrapResumePdfText('Professional Summary', 30)).toBe('Professional Summary');
  });

  it('wraps CJK text without adding characters or English hyphens', () => {
    const value = 'PDK开发，支持PCell验证';
    const wrapped = wrapResumePdfText(value, 6);

    expect(wrapped).toContain('\n');
    expect(wrapped.replace(/\n/g, '')).toBe(value);
    expect(wrapped).not.toContain('-');
  });

  it('keeps CJK punctuation away from unsafe standalone lines', () => {
    const lines = wrapResumePdfText('工程问题（复杂），需要验证。', 5).split('\n');

    expect(lines.every((line) => !/^[，。！？；：、）】》”’]/.test(line))).toBe(true);
    expect(lines.join('')).toBe('工程问题（复杂），需要验证。');
  });
});
