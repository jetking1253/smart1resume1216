import { describe, expect, it } from 'vitest';
import { DEFAULT_RESUME_LAYOUT, INITIAL_DATA } from '../constants';
import { legacyResumeDataToWorkspace } from '../schemas/resumeWorkspace';
import { createTailoredVersionFromMockAnalysis } from '../tailoring/mockFitAnalysis';
import type { ResumeLayoutSettings } from '../types';
import { ResumePdfFontError } from './resumePdfFontConfig';
import {
  buildResumeViewModel,
  createResumePdfSnapshot,
  selectResumeVersionForPdf,
  stableContentHash,
} from './resumeViewModel';

describe('resume PDF view model', () => {
  it('builds one ordered and filtered view model without mutating the source', () => {
    const data = {
      ...INITIAL_DATA,
      customSections: [{ id: 'certificates', title: '证书', content: '证书 A' }],
    };
    const layout = {
      ...DEFAULT_RESUME_LAYOUT,
      sectionOrder: ['summary', 'personal', 'custom:certificates', 'experience', 'projects', 'education', 'skills'],
      hiddenSections: ['projects'],
    } satisfies ResumeLayoutSettings;
    const original = structuredClone(data);
    const viewModel = buildResumeViewModel({
      data,
      layout,
      resumeVersionId: 'master',
      resumeVersionLabel: 'Master Resume',
    });

    expect(viewModel.sections.map((section) => section.key)).toEqual([
      'summary',
      'personal',
      'custom:certificates',
      'experience',
      'education',
      'skills',
    ]);
    expect(data).toEqual(original);
    expect(Object.isFrozen(viewModel)).toBe(true);
    expect(Object.isFrozen(viewModel.sections)).toBe(true);
  });

  it('creates stable immutable snapshot hashes', () => {
    const input = {
      data: INITIAL_DATA,
      layout: DEFAULT_RESUME_LAYOUT,
      resumeVersionId: 'master',
      resumeVersionLabel: 'Master Resume',
    };
    const first = createResumePdfSnapshot(input);
    const second = createResumePdfSnapshot(structuredClone(input));

    expect(first.contentHash).toBe(second.contentHash);
    expect(first.contentHash).toBe(stableContentHash(first.viewModel));
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.viewModel.layout)).toBe(true);
  });

  it('localizes the fixed PDF template without rewriting resume content', () => {
    const data = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        summary: '第一段中文总结。\n---\nSecond evidence-based sentence.',
      },
    };
    const chinese = buildResumeViewModel({
      data,
      layout: DEFAULT_RESUME_LAYOUT,
      resumeVersionId: 'master',
      resumeVersionLabel: 'Master Resume',
      locale: 'zh-CN',
    });
    const english = buildResumeViewModel({
      data,
      layout: DEFAULT_RESUME_LAYOUT,
      resumeVersionId: 'master',
      resumeVersionLabel: 'Master Resume',
      locale: 'en-US',
    });
    const chineseSummary = chinese.sections.find((section) => section.kind === 'summary');
    const englishSummary = english.sections.find((section) => section.kind === 'summary');
    const chineseExperience = chinese.sections.find((section) => section.kind === 'experience');
    const englishExperience = english.sections.find((section) => section.kind === 'experience');
    const englishPersonal = english.sections.find((section) => section.kind === 'personal');

    expect(chinese.locale).toBe('zh-CN');
    expect(english.locale).toBe('en-US');
    expect(chineseSummary?.title).toBe('个人总结');
    expect(englishSummary?.title).toBe('Professional Summary');
    expect(chineseSummary?.kind === 'summary' ? chineseSummary.text : '').toBe(
      '第一段中文总结。 Second evidence-based sentence.',
    );
    expect(englishSummary?.kind === 'summary' ? englishSummary.text : '').toBe(
      '第一段中文总结。 Second evidence-based sentence.',
    );
    expect(chineseExperience?.kind === 'experience' ? chineseExperience.entries[0].dateRange : '').toContain('至今');
    expect(englishExperience?.kind === 'experience' ? englishExperience.entries[0].dateRange : '').toContain('Present');
    expect(englishPersonal?.kind === 'personal' ? englishPersonal.contacts[0] : '').toContain('Phone:');
    expect(englishSummary?.kind === 'summary' ? englishSummary.text : '').not.toContain('\u200B');
  });

  it('rejects unknown PDF font settings instead of silently falling back', () => {
    expect(() =>
      buildResumeViewModel({
        data: INITIAL_DATA,
        layout: { ...DEFAULT_RESUME_LAYOUT, fontFamily: 'Missing Font' },
        resumeVersionId: 'master',
        resumeVersionLabel: 'Master Resume',
      }),
    ).toThrow(ResumePdfFontError);
  });

  it('selects the currently requested tailored resume version for export', () => {
    const workspace = legacyResumeDataToWorkspace(INITIAL_DATA, '2026-07-14T00:00:00.000Z');
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(
      workspace.masterResume,
      'Senior Product Designer\nFigma\nDesign Systems',
      '2026-07-14T00:00:01.000Z',
    );
    const workspaceWithVersion = {
      ...workspace,
      tailoredVersions: [tailoredVersion],
      updatedAt: '2026-07-14T00:00:01.000Z',
    };
    const selected = selectResumeVersionForPdf(INITIAL_DATA, workspaceWithVersion, tailoredVersion.id);
    const snapshot = createResumePdfSnapshot({
      data: selected.data,
      layout: DEFAULT_RESUME_LAYOUT,
      resumeVersionId: selected.id,
      resumeVersionLabel: selected.label,
    });

    expect(selected.id).toBe(tailoredVersion.id);
    expect(snapshot.resumeVersionId).toBe(tailoredVersion.id);
    expect(snapshot.viewModel.resumeVersionId).toBe(tailoredVersion.id);
    expect(snapshot.resumeVersionLabel).toBe(tailoredVersion.jobSnapshot?.title || tailoredVersion.id);
  });
});
