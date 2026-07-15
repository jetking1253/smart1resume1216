import { describe, expect, it } from 'vitest';
import { createFontConfig } from './docxToPdf';

describe('docxToPdf', () => {
  it('creates an isolated fontconfig file with escaped paths', () => {
    const config = createFontConfig('/tmp/fonts & CJK', '/tmp/cache <resume>');

    expect(config).toContain('<dir>/tmp/fonts &amp; CJK</dir>');
    expect(config).toContain('<cachedir>/tmp/cache &lt;resume&gt;</cachedir>');
    expect(config).toContain('<int>0</int>');
  });
});
