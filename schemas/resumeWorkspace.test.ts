import { describe, expect, it } from 'vitest';
import { INITIAL_DATA } from '../constants';
import {
  legacyResumeDataToMasterResume,
  legacyResumeDataToWorkspace,
  MasterResumeSchema,
  ResumePatchSchema,
  ResumeWorkspaceV1Schema,
  TailoredResumeVersionSchema,
  type MasterResume,
  type ResumePatch,
  type TailoredResumeVersion,
} from './resumeWorkspace';

const timestamp = '2026-07-06T00:00:00.000Z';

const validMasterResume = (): MasterResume => legacyResumeDataToMasterResume(INITIAL_DATA);

const validPatch = (targetId: string): ResumePatch => ({
  id: 'patch_1',
  operation: 'replace_text',
  targetId,
  originalText: 'Original text',
  proposedText: 'Proposed text',
  reason: 'Align with stated requirement.',
  linkedRequirementIds: ['requirement_1'],
  sourceEvidenceIds: ['evidence_1'],
  requiresConfirmation: true,
  riskLevel: 'medium',
});

const validTailoredVersion = (): TailoredResumeVersion => {
  const masterResume = validMasterResume();

  return {
    id: 'tailored_1',
    masterResumeId: masterResume.id,
    resumeSnapshot: masterResume,
    patches: [validPatch(masterResume.experiences[0].bullets[0].id)],
    createdAt: timestamp,
    updatedAt: timestamp,
    status: 'draft',
  };
};

describe('resume workspace schemas', () => {
  it('parses a valid MasterResume', () => {
    const parsed = MasterResumeSchema.parse(validMasterResume());

    expect(parsed.basics.fullName).toBe(INITIAL_DATA.personal.fullName);
    expect(parsed.experiences).toHaveLength(INITIAL_DATA.experience.length);
  });

  it('rejects an invalid MasterResume', () => {
    const invalid = {
      ...validMasterResume(),
      experiences: [
        {
          company: 'Missing required fields',
        },
      ],
    };

    expect(() => MasterResumeSchema.parse(invalid)).toThrow();
  });

  it('parses a valid ResumeWorkspaceV1', () => {
    const workspace = legacyResumeDataToWorkspace(INITIAL_DATA, timestamp);
    const parsed = ResumeWorkspaceV1Schema.parse(workspace);

    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.tailoredVersions).toEqual([]);
    expect(parsed.createdAt).toBe(timestamp);
  });

  it('converts legacy ResumeData without losing existing fields', () => {
    const masterResume = legacyResumeDataToMasterResume(INITIAL_DATA);

    expect(masterResume.basics.fullName).toBe(INITIAL_DATA.personal.fullName);
    expect(masterResume.basics.headline).toBe(INITIAL_DATA.personal.jobTitle);
    expect(masterResume.basics.email).toBe(INITIAL_DATA.personal.email);
    expect(masterResume.basics.phone).toBe(INITIAL_DATA.personal.phone);
    expect(masterResume.basics.location).toBe(INITIAL_DATA.personal.location);
    expect(masterResume.summary).toBe(INITIAL_DATA.personal.summary);

    INITIAL_DATA.experience.forEach((legacyExperience, index) => {
      const converted = masterResume.experiences[index];
      expect(converted.company).toBe(legacyExperience.company);
      expect(converted.title).toBe(legacyExperience.role);
      expect(converted.startDate).toBe(legacyExperience.startDate);
      expect(converted.isCurrent).toBe(legacyExperience.current);
      expect(converted.bullets.map((bullet) => bullet.text)).toContain(legacyExperience.description);
    });

    INITIAL_DATA.education.forEach((legacyEducation, index) => {
      const converted = masterResume.education[index];
      expect(converted.institution).toBe(legacyEducation.school);
      expect(converted.degree).toBe(legacyEducation.degree);
      expect(converted.year).toBe(legacyEducation.year);
    });

    expect(masterResume.skills.map((skill) => skill.name)).toEqual(INITIAL_DATA.skills);
  });

  it('keeps TailoredResumeVersion structurally separate from MasterResume', () => {
    const tailoredVersion = TailoredResumeVersionSchema.parse(validTailoredVersion());

    expect(tailoredVersion.masterResumeId).toBe(tailoredVersion.resumeSnapshot.id);
    expect('tailoredVersions' in tailoredVersion.resumeSnapshot).toBe(false);
    expect(() => MasterResumeSchema.parse(tailoredVersion)).toThrow();
  });

  it('rejects an invalid patch shape', () => {
    const invalidPatch = {
      ...validPatch('bullet_1'),
      operation: 'mutate_master_resume',
    };

    expect(() => ResumePatchSchema.parse(invalidPatch)).toThrow();
  });

  it('rejects a tailored version whose snapshot does not match its masterResumeId', () => {
    const invalidVersion = {
      ...validTailoredVersion(),
      masterResumeId: 'master_different',
    };

    expect(() => TailoredResumeVersionSchema.parse(invalidVersion)).toThrow();
  });
});
