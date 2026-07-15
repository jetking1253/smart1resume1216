import { describe, expect, it } from 'vitest';
import { INITIAL_DATA } from '../constants';
import { legacyResumeDataToMasterResume } from '../schemas/resumeWorkspace';
import {
  analyzeMockFit,
  applyPatchesToMasterResume,
  createJobSnapshotFromText,
  createTailoredVersionFromMockAnalysis,
} from './mockFitAnalysis';

const timestamp = '2026-07-07T00:00:00.000Z';
const jdText = [
  'Senior Product Designer',
  'Requirements',
  '- React design systems',
  '- User research',
  '- Payments security clearance',
].join('\n');

describe('mock fit analysis', () => {
  it('creates deterministic JD fit analysis from existing resume evidence', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const analysis = analyzeMockFit(masterResume, jdText, timestamp);

    expect(analysis.jobSnapshot.requirements).toHaveLength(3);
    expect(analysis.score).toBeGreaterThan(0);
    expect(analysis.patches.length).toBeGreaterThan(0);
    expect(analysis.patches.some((patch) => patch.operation === 'emphasize')).toBe(true);
    expect(analysis.hasVisibleChanges).toBe(true);
  });

  it('does not treat Chinese section headings as the job title', () => {
    const snapshot = createJobSnapshotFromText(
      ['职位描述', '岗位职责', '- 负责 PDK 开发', '任职要求', '- 熟悉 Python'].join('\n'),
      timestamp,
    );

    expect(snapshot.title).toBe('JD 定制版');
    expect(snapshot.requirements.map((requirement) => requirement.text)).toEqual([
      '负责 PDK 开发',
      '熟悉 Python',
    ]);
  });

  it('uses an explicit labeled job title when provided', () => {
    const snapshot = createJobSnapshotFromText(
      ['职位描述', '职位名称：PDK Engineer', '- 熟悉 PDK 开发'].join('\n'),
      timestamp,
    );

    expect(snapshot.title).toBe('PDK Engineer');
    expect(snapshot.requirements.map((requirement) => requirement.text)).toEqual(['熟悉 PDK 开发']);
  });

  it('does not fabricate unsupported requirements into patches', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const analysis = analyzeMockFit(masterResume, jdText, timestamp);
    const patchText = analysis.patches.map((patch) => `${patch.originalText} ${patch.proposedText}`).join(' ');

    expect(patchText.toLowerCase()).not.toContain('payments security clearance');
    expect(analysis.requirementMatches.some((match) => match.requirementText.includes('Payments'))).toBe(true);
  });

  it('creates one patch per evidence target and aggregates linked requirements', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const analysis = analyzeMockFit(
      masterResume,
      ['Senior Designer', '- React product work', '- React design systems'].join('\n'),
      timestamp,
    );
    const targetIds = analysis.patches.map((patch) => patch.targetId);

    expect(new Set(targetIds).size).toBe(targetIds.length);
    expect(analysis.patches.some((patch) => patch.linkedRequirementIds.length > 1)).toBe(true);
  });

  it('applies patches without mutating the Master Resume', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const before = JSON.stringify(masterResume);
    const analysis = analyzeMockFit(masterResume, jdText, timestamp);
    const snapshot = applyPatchesToMasterResume(masterResume, analysis.patches);

    expect(JSON.stringify(masterResume)).toBe(before);
    expect(snapshot).not.toBe(masterResume);
    expect(snapshot.id).toBe(masterResume.id);
  });

  it('creates a visibly different snapshot by ranking evidence and omitting unmatched skills', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const analysis = analyzeMockFit(masterResume, jdText, timestamp);
    const snapshot = applyPatchesToMasterResume(masterResume, analysis.patches);

    expect(snapshot.skills.map((skill) => skill.name)).toEqual(['React', 'Design Systems', 'User Research']);
    expect(snapshot.skills).not.toEqual(masterResume.skills);
    expect(masterResume.skills.map((skill) => skill.name)).toEqual([
      'Figma',
      'React',
      'Design Systems',
      'Prototyping',
      'User Research',
    ]);
  });

  it('creates a TailoredResumeVersion snapshot separate from Master Resume', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(masterResume, jdText, timestamp);

    expect(tailoredVersion.masterResumeId).toBe(masterResume.id);
    expect(tailoredVersion.resumeSnapshot).not.toBe(masterResume);
    expect(tailoredVersion.resumeSnapshot.id).toBe(masterResume.id);
    expect(tailoredVersion.status).toBe('draft');
  });
});
