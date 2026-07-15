import { describe, expect, it } from 'vitest';
import { INITIAL_DATA } from '../constants';
import { legacyResumeDataToMasterResume } from '../schemas/resumeWorkspace';
import { createTailoredVersionFromMockAnalysis } from './mockFitAnalysis';
import { compareMasterToTailoredVersion } from './versionComparison';

const timestamp = '2026-07-07T00:00:00.000Z';
const jdText = ['Senior Product Designer', 'Requirements', '- Design systems', '- User research'].join('\n');

describe('version comparison', () => {
  it('summarizes patches for a tailored version', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(masterResume, jdText, timestamp);
    const comparison = compareMasterToTailoredVersion(masterResume, tailoredVersion);

    expect(comparison.versionId).toBe(tailoredVersion.id);
    expect(comparison.jobTitle).toBe('Senior Product Designer');
    expect(comparison.patchCount).toBe(tailoredVersion.patches.length);
    expect(comparison.changedTargetIds.length).toBeGreaterThan(0);
  });

  it('rejects tailored versions for a different master resume', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(masterResume, jdText, timestamp);

    expect(() =>
      compareMasterToTailoredVersion(
        {
          ...masterResume,
          id: 'master_other',
        },
        tailoredVersion,
      ),
    ).toThrow();
  });
});
