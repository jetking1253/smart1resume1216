import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RESUME_SECTION_ORDER,
  FIXED_RESUME_LAYOUT,
  RESUME_FONT_OPTIONS,
  RESUME_LOCALE_OPTIONS,
} from './constants';

describe('resume font options', () => {
  it('offers exactly five common Chinese and five common English fonts', () => {
    expect(RESUME_FONT_OPTIONS.filter((option) => option.group === 'zh')).toHaveLength(5);
    expect(RESUME_FONT_OPTIONS.filter((option) => option.group === 'en')).toHaveLength(5);
    expect(new Set(RESUME_FONT_OPTIONS.map((option) => option.value)).size).toBe(10);
  });

  it('defines two language versions on one fixed A4 layout', () => {
    expect(RESUME_LOCALE_OPTIONS.map((option) => option.value)).toEqual(['zh-CN', 'en-US']);
    expect(FIXED_RESUME_LAYOUT).toMatchObject({
      baseFontSize: 14,
      lineHeight: 1.45,
      sectionSpacing: 18,
      photoSize: 120,
      photoPositionX: 1,
      photoPositionY: 0,
      hiddenSections: [],
    });
    expect(FIXED_RESUME_LAYOUT.sectionOrder).toEqual(DEFAULT_RESUME_SECTION_ORDER);
  });
});
