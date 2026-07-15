import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PDFPreviewPane from './PDFPreviewPane';
import { DEFAULT_RESUME_LAYOUT, INITIAL_DATA } from '../constants';

describe('PDFPreviewPane', () => {
  it('renders resume content without relying on an embedded PDF iframe', () => {
    const markup = renderToStaticMarkup(<PDFPreviewPane data={INITIAL_DATA} />);

    expect(markup).toContain('Alex Morgan');
    expect(markup).toContain('TechFlow Solutions');
    expect(markup).toContain('Figma');
    expect(markup).toContain('个人总结');
    expect(markup).not.toContain('<iframe');
    expect(markup).toContain('data-print-boundary="1"');
  });

  it('renders section headings with icons and underlines', () => {
    const markup = renderToStaticMarkup(<PDFPreviewPane data={INITIAL_DATA} />);

    expect(markup).toContain('个人总结');
    expect(markup).toContain('工作经历');
    expect(markup).toContain('项目经历');
    expect(markup).toContain('教育经历');
    expect(markup).toContain('专业技能');
    expect(markup).toContain('flex items-center gap-2 border-b border-slate-200 pb-2');
    expect(markup).toContain('<svg');
  });

  it('applies resume layout font settings to the preview page', () => {
    const markup = renderToStaticMarkup(
      <PDFPreviewPane
        data={INITIAL_DATA}
        layout={{
          fontFamily: 'Georgia, serif',
          baseFontSize: 18,
          sectionOrder: ['personal', 'summary', 'experience', 'projects', 'education', 'skills'],
          hiddenSections: [],
          lineHeight: 1.75,
          sectionSpacing: 32,
          photoSize: 80,
          photoPositionX: 0.96,
          photoPositionY: 0.04,
        }}
      />,
    );

    expect(markup).toContain('font-family:Georgia, serif');
    expect(markup).toContain('font-size:18px');
    expect(markup).toContain('font-size:38.25px');
  });

  it('renders resume sections using the configured section order', () => {
    const markup = renderToStaticMarkup(
      <PDFPreviewPane
        data={INITIAL_DATA}
        layout={{
          fontFamily: 'Georgia, serif',
          baseFontSize: 16,
          sectionOrder: ['skills', 'education', 'summary', 'experience', 'projects', 'personal'],
          hiddenSections: [],
          lineHeight: 1.75,
          sectionSpacing: 32,
          photoSize: 80,
          photoPositionX: 0.96,
          photoPositionY: 0.04,
        }}
      />,
    );

    expect(markup).toContain('data-section="skills"');
    expect(markup).toContain('data-section="education"');
    expect(markup).toContain('data-section="summary"');
    expect(markup).toContain('data-section="skills" class="break-inside-avoid" style="order:0');
    expect(markup).toContain('data-section="education" class="break-inside-avoid" style="order:1');
    expect(markup).toContain('data-section="summary" class="text-slate-700" style="order:2');
  });

  it('supports hidden sections, custom sections, and global spacing controls', () => {
    const markup = renderToStaticMarkup(
      <PDFPreviewPane
        data={{
          ...INITIAL_DATA,
          customSections: [{ id: 'awards', title: 'Awards', content: 'Best portfolio award' }],
        }}
        layout={{
          fontFamily: 'Georgia, serif',
          baseFontSize: 16,
          sectionOrder: ['custom:awards', 'personal', 'summary', 'experience', 'projects', 'education', 'skills'],
          hiddenSections: ['skills'],
          lineHeight: 1.2,
          sectionSpacing: 12,
          photoSize: 80,
          photoPositionX: 0.96,
          photoPositionY: 0.04,
        }}
      />,
    );

    expect(markup).toContain('data-section="custom:awards"');
    expect(markup).toContain('Awards');
    expect(markup).toContain('Best portfolio award');
    expect(markup).toContain('margin-bottom:12px');
    expect(markup).toContain('line-height:19.2px');
    expect(markup).not.toContain('data-section="skills"');
  });

  it('treats personal details as a reorderable module with global spacing and line height', () => {
    const markup = renderToStaticMarkup(
      <PDFPreviewPane
        data={INITIAL_DATA}
        layout={{
          ...DEFAULT_RESUME_LAYOUT,
          sectionOrder: ['skills', 'personal', 'summary', 'experience', 'projects', 'education'],
          lineHeight: 1.2,
          sectionSpacing: 12,
        }}
      />,
    );

    expect(markup).toContain('data-section="personal"');
    expect(markup).toContain('data-section="personal" class="break-inside-avoid" style="order:1;margin-bottom:12px');
    expect(markup).toContain('line-height:35.699999999999996px');
  });

  it('renders the photo with persisted size and free-position coordinates', () => {
    const markup = renderToStaticMarkup(
      <PDFPreviewPane
        data={{
          ...INITIAL_DATA,
          personal: { ...INITIAL_DATA.personal, photoUrl: 'data:image/png;base64,abc' },
        }}
        layout={{
          ...DEFAULT_RESUME_LAYOUT,
          photoSize: 120,
          photoPositionX: 0.25,
          photoPositionY: 0.4,
        }}
      />,
    );

    expect(markup).toContain('data-resume-photo="true"');
    expect(markup).toContain('data-photo-position-x="0.25"');
    expect(markup).toContain('data-photo-position-y="0.4"');
    expect(markup).toContain('data-photo-size="120"');
  });
});
