import { describe, expect, it } from 'vitest';
import { DEFAULT_RESUME_LAYOUT, INITIAL_DATA } from '../constants';
import type { ResumeData, ResumeLocale } from '../types';
import {
  countPdfPages,
  createResumePdfArtifact,
  isResumePdfArtifactCurrent,
  pdfFileName,
} from './downloadPdf';
import { createResumePdfSnapshot } from './resumeViewModel';

const snapshotFor = (
  data: ResumeData,
  resumeVersionId = 'master',
  locale: ResumeLocale = 'zh-CN',
) =>
  createResumePdfSnapshot({
    data,
    layout: DEFAULT_RESUME_LAYOUT,
    resumeVersionId,
    resumeVersionLabel: resumeVersionId === 'master' ? 'Master Resume' : 'Tailored Resume',
    locale,
  });

const chineseFixture: ResumeData = {
  ...INITIAL_DATA,
  personal: {
    ...INITIAL_DATA.personal,
    fullName: '张明',
    jobTitle: 'PDK 工程师',
    location: '上海',
    summary: '熟悉 PDK 开发、PCell 设计、版图验证流程及 EDA 自动化脚本开发。',
  },
  skills: ['Python', 'Linux', 'PDK', 'PCell', 'DRC'],
};

const mixedLanguageFixture: ResumeData = {
  ...chineseFixture,
  personal: {
    ...chineseFixture.personal,
    summary: '负责 PDK delivery、PCell 设计与 DRC/LVS verification，支持跨团队 release。',
  },
};

const photoFixture: ResumeData = {
  ...mixedLanguageFixture,
  personal: {
    ...mixedLanguageFixture.personal,
    photoUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  },
};

const longBulletFixture: ResumeData = {
  ...mixedLanguageFixture,
  experience: [
    {
      ...mixedLanguageFixture.experience[0],
      id: 'long-bullet',
      description: Array.from(
        { length: 18 },
        (_, index) => `第 ${index + 1} 项：完成跨工艺平台的 PDK 自动化验证、问题定位、回归测试与发布记录维护，确保交付证据可追踪。`,
      ).join(' '),
    },
  ],
};

const twoPageFixture: ResumeData = {
  ...mixedLanguageFixture,
  experience: Array.from({ length: 14 }, (_, index) => ({
    ...mixedLanguageFixture.experience[index % mixedLanguageFixture.experience.length],
    id: `two-page-${index}`,
    company: `示例公司 ${index + 1}`,
    description: [
      '负责 PDK、PCell、DRC 与 LVS 流程维护。',
      '使用 Python、SKILL 和 TCL 建立自动化回归与发布检查。',
      '与设计、验证和工艺团队协作定位问题并保留可追踪证据。',
    ].join('\n'),
  })),
};

const fixtures = [
  ['English', INITIAL_DATA],
  ['Chinese', chineseFixture],
  ['mixed-language', mixedLanguageFixture],
  ['photo', photoFixture],
  ['long-bullet', longBulletFixture],
  ['two-page', twoPageFixture],
] as const;

describe('React PDF generation', () => {
  it.each(fixtures)('generates a non-empty PDF for the %s fixture', async (_name, data) => {
    const previewSnapshot = snapshotFor(data);
    const artifact = await createResumePdfArtifact(previewSnapshot);
    const bytes = new Uint8Array(await artifact.blob.arrayBuffer());

    expect(new TextDecoder('latin1').decode(bytes.slice(0, 4))).toBe('%PDF');
    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(artifact.snapshot.contentHash).toBe(previewSnapshot.contentHash);
    expect(isResumePdfArtifactCurrent(artifact, previewSnapshot)).toBe(true);
  }, 30_000);

  it('paginates the two-page fixture beyond one A4 page', async () => {
    const artifact = await createResumePdfArtifact(snapshotFor(twoPageFixture));
    expect(await countPdfPages(artifact.blob)).toBeGreaterThan(1);
  }, 30_000);

  it('keeps preview and export inputs on the same stable content hash', async () => {
    const previewSnapshot = snapshotFor(mixedLanguageFixture, 'tailored-version-1');
    const artifact = await createResumePdfArtifact(previewSnapshot);

    expect(artifact.snapshot).toBe(previewSnapshot);
    expect(artifact.snapshot.contentHash).toBe(previewSnapshot.contentHash);
    expect(artifact.snapshot.resumeVersionId).toBe('tailored-version-1');
  }, 30_000);

  it.each(['zh-CN', 'en-US'] as const)('generates the fixed %s language version', async (locale) => {
    const snapshot = snapshotFor(mixedLanguageFixture, 'master', locale);
    const artifact = await createResumePdfArtifact(snapshot);
    const bytes = new Uint8Array(await artifact.blob.arrayBuffer());

    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(artifact.snapshot.locale).toBe(locale);
    expect(artifact.snapshot.viewModel.locale).toBe(locale);
  }, 30_000);

  it('normalizes generated PDF file names', () => {
    expect(pdfFileName('张明/Resume.docx')).toBe('张明-Resume.pdf');
    expect(pdfFileName('Resume.pdf')).toBe('Resume.pdf');
  });
});
