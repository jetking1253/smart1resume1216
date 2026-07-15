import { readFile } from 'node:fs/promises';
import { Packer } from 'docx';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RESUME_LAYOUT, INITIAL_DATA } from '../constants';
import type { ResumeLayoutSettings } from '../types';
import { buildWordDocument, type WordSectionIconData, wordFileNameFromPdfName } from './downloadWord';

const loadSectionIcons = async () => {
  const iconNames = ['personal', 'summary', 'experience', 'projects', 'education', 'skills', 'custom'] as const;
  const entries = await Promise.all(
    iconNames.map(async (name) => [name, new Uint8Array(await readFile(`public/resume-icons/${name}.png`))] as const),
  );
  return Object.fromEntries(entries) as WordSectionIconData;
};

describe('downloadWord', () => {
  it('builds a real docx package instead of an HTML doc wrapper', async () => {
    const data = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        fullName: '张明',
        jobTitle: 'PDK 工程师',
        location: '上海',
        summary: '熟悉 PCell、版图验证和自动化脚本开发。',
      },
      skills: ['Python', 'Linux', 'PDK', 'PCell', 'DRC', '发布质量明显提升'],
      customSections: [{ id: 'certifications', title: '证书', content: '示例证书' }],
    };
    const layout: ResumeLayoutSettings = {
      ...DEFAULT_RESUME_LAYOUT,
      lineHeight: 2.2,
      sectionOrder: [
        'summary',
        'personal',
        'experience',
        'projects',
        'education',
        'skills',
        'custom:certifications',
      ],
    };
    const document = buildWordDocument(data, layout, null, await loadSectionIcons());

    const buffer = await Packer.toBuffer(document);
    expect(buffer.byteLength).toBeGreaterThan(1000);
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);

    const archive = await JSZip.loadAsync(buffer);
    const documentXml = await archive.file('word/document.xml')?.async('string');
    expect(documentXml).toBeTruthy();
    expect(documentXml?.match(/<w:tbl>/g)?.length).toBeGreaterThanOrEqual(8);
    expect(documentXml).toContain('<w:top w:val="nil"');
    expect(documentXml).toContain('<w:bottom w:val="single"');
    expect(documentXml).toContain('个人信息');
    expect(documentXml).toContain('个人总结');
    expect(documentXml).toContain('工作经历');

    const mediaFiles = Object.keys(archive.files).filter((name) => /^word\/media\/.+\.png$/.test(name));
    expect(mediaFiles).toHaveLength(7);
    expect(documentXml?.match(/<w:drawing>/g)?.length).toBeGreaterThanOrEqual(7);

    const summaryIndex = documentXml?.indexOf('个人总结') ?? -1;
    const personalIndex = documentXml?.indexOf('个人信息') ?? -1;
    const experienceIndex = documentXml?.indexOf('工作经历') ?? -1;
    expect(summaryIndex).toBeGreaterThanOrEqual(0);
    expect(personalIndex).toBeGreaterThan(summaryIndex);
    expect(experienceIndex).toBeGreaterThan(personalIndex);
    expect(documentXml?.slice(personalIndex, experienceIndex)).toContain('w:line="462"');
  });

  it('converts PDF or legacy Word names into safe docx document names', () => {
    expect(wordFileNameFromPdfName('张明/Resume.pdf')).toBe('张明-Resume.docx');
    expect(wordFileNameFromPdfName('Resume.doc')).toBe('Resume.docx');
    expect(wordFileNameFromPdfName('Resume.docx')).toBe('Resume.docx');
  });
});
