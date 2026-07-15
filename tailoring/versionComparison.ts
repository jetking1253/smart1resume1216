import {
  MasterResumeSchema,
  TailoredResumeVersionSchema,
  type MasterResume,
  type ResumePatch,
  type TailoredResumeVersion,
} from '../schemas/resumeWorkspace';

export interface VersionComparison {
  versionId: string;
  jobTitle: string;
  patchCount: number;
  requirementCount: number;
  changedTargetIds: string[];
  patches: ResumePatch[];
}

export const compareMasterToTailoredVersion = (
  masterResume: MasterResume,
  tailoredVersion: TailoredResumeVersion,
): VersionComparison => {
  const parsedMasterResume = MasterResumeSchema.parse(masterResume);
  const parsedVersion = TailoredResumeVersionSchema.parse(tailoredVersion);

  if (parsedVersion.masterResumeId !== parsedMasterResume.id) {
    throw new Error('Tailored version does not belong to this Master Resume.');
  }

  return {
    versionId: parsedVersion.id,
    jobTitle: parsedVersion.jobSnapshot?.title || 'Untitled JD',
    patchCount: parsedVersion.patches.length,
    requirementCount: parsedVersion.jobSnapshot?.requirements.length || 0,
    changedTargetIds: Array.from(new Set(parsedVersion.patches.map((patch) => patch.targetId))),
    patches: parsedVersion.patches,
  };
};
