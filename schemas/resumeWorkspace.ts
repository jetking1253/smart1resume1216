import { z } from 'zod';
import type { CustomSection, Experience, Project, ResumeData } from '../types';

const IdSchema = z.string().min(1);
const IsoTimestampSchema = z.string().datetime();
const MetadataSchema = z.record(z.string(), z.unknown()).default({});

const nullableString = z.string().nullable();

export const BulletSchema = z
  .object({
    id: IdSchema,
    text: z.string(),
    sourceEvidenceIds: z.array(IdSchema).default([]),
    metadata: MetadataSchema,
  })
  .strict();

export const BasicsSchema = z
  .object({
    fullName: z.string(),
    headline: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    photoUrl: nullableString,
    links: z.array(z.string()).default([]),
    legacyMetadata: MetadataSchema,
  })
  .strict();

export const ExperienceEntrySchema = z
  .object({
    id: IdSchema,
    company: z.string(),
    title: z.string(),
    location: z.string().default(''),
    startDate: z.string(),
    endDate: nullableString,
    isCurrent: z.boolean(),
    bullets: z.array(BulletSchema),
    metadata: MetadataSchema,
  })
  .strict();

export const ProjectEntrySchema = z
  .object({
    id: IdSchema,
    name: z.string(),
    role: z.string().default(''),
    startDate: z.string().default(''),
    endDate: nullableString.default(null),
    description: z.string().default(''),
    bullets: z.array(BulletSchema).default([]),
    metadata: MetadataSchema,
  })
  .strict();

export const EducationEntrySchema = z
  .object({
    id: IdSchema,
    institution: z.string(),
    degree: z.string(),
    fieldOfStudy: z.string().default(''),
    year: z.string(),
    bullets: z.array(BulletSchema).default([]),
    metadata: MetadataSchema,
  })
  .strict();

export const SkillSchema = z
  .object({
    id: IdSchema,
    name: z.string(),
    category: z.string().default(''),
    sourceEvidenceIds: z.array(IdSchema).default([]),
    metadata: MetadataSchema,
  })
  .strict();

export const CustomSectionSchema = z
  .object({
    id: IdSchema,
    title: z.string(),
    content: z.string(),
    metadata: MetadataSchema,
  })
  .strict();

export const MasterResumeMetadataSchema = z
  .object({
    sourceFormat: z.string().default('smartresume-master'),
    importedAt: z.string().optional(),
    legacyMetadata: MetadataSchema,
    unclassified: MetadataSchema,
  })
  .strict();

export const MasterResumeSchema = z
  .object({
    id: IdSchema,
    basics: BasicsSchema,
    summary: z.string(),
    experiences: z.array(ExperienceEntrySchema),
    projects: z.array(ProjectEntrySchema),
    education: z.array(EducationEntrySchema),
    skills: z.array(SkillSchema),
    customSections: z.array(CustomSectionSchema).default([]),
    metadata: MasterResumeMetadataSchema,
  })
  .strict();

export const JobRequirementSchema = z
  .object({
    id: IdSchema,
    text: z.string(),
    metadata: MetadataSchema,
  })
  .strict();

export const JobSnapshotSchema = z
  .object({
    id: IdSchema,
    title: z.string().default(''),
    company: z.string().default(''),
    description: z.string().default(''),
    requirements: z.array(JobRequirementSchema).default([]),
    metadata: MetadataSchema,
  })
  .strict();

export const ResumePatchSchema = z
  .object({
    id: IdSchema,
    operation: z.enum([
      'replace_text',
      'add_bullet',
      'remove_bullet',
      'reorder',
      'emphasize',
      'deemphasize',
    ]),
    targetId: IdSchema,
    originalText: z.string(),
    proposedText: z.string(),
    reason: z.string(),
    linkedRequirementIds: z.array(IdSchema),
    sourceEvidenceIds: z.array(IdSchema),
    requiresConfirmation: z.boolean(),
    riskLevel: z.enum(['low', 'medium', 'high']),
  })
  .strict();

export const TailoredResumeVersionSchema = z
  .object({
    id: IdSchema,
    masterResumeId: IdSchema,
    parentVersionId: IdSchema.optional(),
    jobSnapshot: JobSnapshotSchema.optional(),
    resumeSnapshot: MasterResumeSchema,
    patches: z.array(ResumePatchSchema),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
    status: z.enum(['draft', 'reviewed', 'exported']),
  })
  .strict()
  .refine((version) => version.resumeSnapshot.id === version.masterResumeId, {
    message: 'resumeSnapshot.id must match masterResumeId',
    path: ['resumeSnapshot', 'id'],
  });

export const ResumeWorkspaceV1Schema = z
  .object({
    schemaVersion: z.literal(1),
    masterResume: MasterResumeSchema,
    tailoredVersions: z.array(TailoredResumeVersionSchema),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
  })
  .strict();

export const LegacyExperienceSchema = z
  .object({
    id: z.string(),
    company: z.string(),
    role: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    current: z.boolean(),
    description: z.string(),
  })
  .strict();

export const LegacyProjectSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    role: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    current: z.boolean(),
    description: z.string(),
  })
  .strict();

export const LegacyEducationSchema = z
  .object({
    id: z.string(),
    school: z.string(),
    degree: z.string(),
    year: z.string(),
  })
  .strict();

export const LegacyCustomSectionSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    content: z.string(),
  })
  .strict();

export const LegacyResumeDataSchema = z
  .object({
    personal: z
      .object({
        fullName: z.string(),
        jobTitle: z.string(),
        email: z.string(),
        phone: z.string(),
        location: z.string(),
        summary: z.string(),
        photoUrl: z.string().nullable(),
      })
      .strict(),
    experience: z.array(LegacyExperienceSchema),
    projects: z.array(LegacyProjectSchema).default([]),
    education: z.array(LegacyEducationSchema),
    skills: z.array(z.string()),
    customSections: z.array(LegacyCustomSectionSchema).default([]),
  })
  .strict();

export type Bullet = z.infer<typeof BulletSchema>;
export type Basics = z.infer<typeof BasicsSchema>;
export type ExperienceEntry = z.infer<typeof ExperienceEntrySchema>;
export type ProjectEntry = z.infer<typeof ProjectEntrySchema>;
export type EducationEntry = z.infer<typeof EducationEntrySchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type CustomSectionEntry = z.infer<typeof CustomSectionSchema>;
export type MasterResume = z.infer<typeof MasterResumeSchema>;
export type JobSnapshot = z.infer<typeof JobSnapshotSchema>;
export type ResumePatch = z.infer<typeof ResumePatchSchema>;
export type TailoredResumeVersion = z.infer<typeof TailoredResumeVersionSchema>;
export type ResumeWorkspaceV1 = z.infer<typeof ResumeWorkspaceV1Schema>;

const normalizeIdPart = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

const stableHash = (parts: Array<string | number | boolean | null | undefined>) => {
  const input = parts.map((part) => String(part ?? '')).join('|');
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
};

const stableId = (
  prefix: string,
  parts: Array<string | number | boolean | null | undefined>,
  preferredId?: string,
) => {
  const normalizedPreferredId = preferredId ? normalizeIdPart(preferredId) : '';
  if (normalizedPreferredId) return `${prefix}_${normalizedPreferredId}`;
  return `${prefix}_${stableHash(parts)}`;
};

const legacyDescriptionToBullets = (experience: Experience, index: number): Bullet[] => {
  if (!experience.description) return [];

  return [
    {
      id: stableId('bullet', ['experience', experience.id, index, experience.description]),
      text: experience.description,
      sourceEvidenceIds: [],
      metadata: {
        legacyField: 'experience.description',
        legacyExperienceId: experience.id,
      },
    },
  ];
};

const legacyProjectDescriptionToBullets = (project: Project, index: number): Bullet[] => {
  if (!project.description) return [];

  return [
    {
      id: stableId('bullet', ['project', project.id, index, project.description]),
      text: project.description,
      sourceEvidenceIds: [],
      metadata: {
        legacyField: 'projects.description',
        legacyProjectId: project.id,
      },
    },
  ];
};

const legacyEducationBullets = (): Bullet[] => [];

const legacyCustomSectionToMaster = (section: CustomSection, index: number): CustomSectionEntry => ({
  id: stableId('custom-section', [section.title, section.content, index], section.id),
  title: section.title,
  content: section.content,
  metadata: {
    legacyId: section.id,
  },
});

export const validateMasterResume = (value: unknown): MasterResume =>
  MasterResumeSchema.parse(value);

export const validateTailoredResumeVersion = (value: unknown): TailoredResumeVersion =>
  TailoredResumeVersionSchema.parse(value);

export const validateResumeWorkspaceV1 = (value: unknown): ResumeWorkspaceV1 =>
  ResumeWorkspaceV1Schema.parse(value);

export const validateResumePatch = (value: unknown): ResumePatch => ResumePatchSchema.parse(value);

export const legacyResumeDataToMasterResume = (legacy: ResumeData): MasterResume => {
  const parsedLegacy = LegacyResumeDataSchema.parse(legacy);
  const masterResumeId = stableId('master', [
    parsedLegacy.personal.fullName,
    parsedLegacy.personal.email,
    parsedLegacy.personal.phone,
  ]);

  const masterResume: MasterResume = {
    id: masterResumeId,
    basics: {
      fullName: parsedLegacy.personal.fullName,
      headline: parsedLegacy.personal.jobTitle,
      email: parsedLegacy.personal.email,
      phone: parsedLegacy.personal.phone,
      location: parsedLegacy.personal.location,
      photoUrl: parsedLegacy.personal.photoUrl,
      links: [],
      legacyMetadata: {
        legacyFieldMap: {
          headline: 'personal.jobTitle',
        },
      },
    },
    summary: parsedLegacy.personal.summary,
    experiences: parsedLegacy.experience.map((experience, index) => ({
      id: stableId(
        'experience',
        [experience.company, experience.role, experience.startDate, experience.endDate, index],
        experience.id,
      ),
      company: experience.company,
      title: experience.role,
      location: '',
      startDate: experience.startDate,
      endDate: experience.current ? null : experience.endDate,
      isCurrent: experience.current,
      bullets: legacyDescriptionToBullets(experience, index),
      metadata: {
        legacyId: experience.id,
        legacyFieldMap: {
          title: 'experience.role',
          bullets: 'experience.description',
          isCurrent: 'experience.current',
        },
        unclassified: {
          originalEndDate: experience.endDate,
        },
      },
    })),
    projects: parsedLegacy.projects.map((project, index) => ({
      id: stableId('project', [project.name, project.role, project.startDate, project.endDate, index], project.id),
      name: project.name,
      role: project.role,
      startDate: project.startDate,
      endDate: project.current ? null : project.endDate,
      description: project.description,
      bullets: legacyProjectDescriptionToBullets(project, index),
      metadata: {
        legacyId: project.id,
        legacyFieldMap: {
          name: 'projects.name',
          role: 'projects.role',
          bullets: 'projects.description',
          isCurrent: 'projects.current',
        },
        unclassified: {
          originalEndDate: project.endDate,
        },
      },
    })),
    education: parsedLegacy.education.map((education, index) => ({
      id: stableId('education', [education.school, education.degree, education.year, index], education.id),
      institution: education.school,
      degree: education.degree,
      fieldOfStudy: '',
      year: education.year,
      bullets: legacyEducationBullets(),
      metadata: {
        legacyId: education.id,
        legacyFieldMap: {
          institution: 'education.school',
        },
      },
    })),
    skills: parsedLegacy.skills.map((skill, index) => ({
      id: stableId('skill', [skill, index]),
      name: skill,
      category: '',
      sourceEvidenceIds: [],
      metadata: {
        legacyIndex: index,
      },
    })),
    customSections: parsedLegacy.customSections.map(legacyCustomSectionToMaster),
    metadata: {
      sourceFormat: 'ResumeData',
      legacyMetadata: {
        personalFields: Object.keys(parsedLegacy.personal),
        experienceCount: parsedLegacy.experience.length,
        projectCount: parsedLegacy.projects.length,
        educationCount: parsedLegacy.education.length,
        skillCount: parsedLegacy.skills.length,
        customSectionCount: parsedLegacy.customSections.length,
      },
      unclassified: {},
    },
  };

  return MasterResumeSchema.parse(masterResume);
};

export const legacyResumeDataToWorkspace = (
  legacy: ResumeData,
  timestamp = new Date().toISOString(),
): ResumeWorkspaceV1 => {
  const masterResume = legacyResumeDataToMasterResume(legacy);

  return ResumeWorkspaceV1Schema.parse({
    schemaVersion: 1,
    masterResume,
    tailoredVersions: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  });
};

export const masterResumeToLegacyResumeData = (masterResume: MasterResume): ResumeData => {
  const parsedMasterResume = MasterResumeSchema.parse(masterResume);

  return {
    personal: {
      fullName: parsedMasterResume.basics.fullName,
      jobTitle: parsedMasterResume.basics.headline,
      email: parsedMasterResume.basics.email,
      phone: parsedMasterResume.basics.phone,
      location: parsedMasterResume.basics.location,
      summary: parsedMasterResume.summary,
      photoUrl: parsedMasterResume.basics.photoUrl,
    },
    experience: parsedMasterResume.experiences.map((experience) => ({
      id: experience.id,
      company: experience.company,
      role: experience.title,
      startDate: experience.startDate,
      endDate: experience.endDate ?? '',
      current: experience.isCurrent,
      description: experience.bullets.map((bullet) => bullet.text).join('\n'),
    })),
    projects: parsedMasterResume.projects.map((project) => ({
      id: project.id,
      name: project.name,
      role: project.role,
      startDate: project.startDate,
      endDate: project.endDate ?? '',
      current: project.endDate === null,
      description: project.bullets.map((bullet) => bullet.text).join('\n') || project.description,
    })),
    education: parsedMasterResume.education.map((education) => ({
      id: education.id,
      school: education.institution,
      degree: education.degree,
      year: education.year,
    })),
    skills: parsedMasterResume.skills.map((skill) => skill.name),
    customSections: parsedMasterResume.customSections.map((section) => ({
      id: section.id,
      title: section.title,
      content: section.content,
    })),
  };
};
