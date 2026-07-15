import {
  JobSnapshotSchema,
  MasterResumeSchema,
  ResumePatchSchema,
  TailoredResumeVersionSchema,
  type JobSnapshot,
  type MasterResume,
  type ResumePatch,
  type TailoredResumeVersion,
} from '../schemas/resumeWorkspace';

export interface RequirementMatch {
  requirementId: string;
  requirementText: string;
  matchedTargetIds: string[];
  matchedTerms: string[];
}

export interface MockFitAnalysis {
  jobSnapshot: JobSnapshot;
  score: number;
  requirementMatches: RequirementMatch[];
  patches: ResumePatch[];
  hasVisibleChanges: boolean;
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9+#.\s-]+/g, ' ');

const tokenize = (value: string) =>
  Array.from(
    new Set(
      normalize(value)
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 3),
    ),
  );

const stableHash = (parts: Array<string | number | boolean | null | undefined>) => {
  const input = parts.map((part) => String(part ?? '')).join('|');
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
};

const stableId = (prefix: string, parts: Array<string | number | boolean | null | undefined>) =>
  `${prefix}_${stableHash(parts)}`;

const JD_SECTION_HEADING_PATTERN = /^(?:job\s+description|position\s+description|responsibilities|requirements|qualifications|about|summary|职位描述|岗位描述|工作描述|岗位职责|职位职责|工作职责|任职要求|职位要求|岗位要求|任职资格|职位资格)\s*[:：]?$/i;

const normalizeJdLine = (line: string) =>
  line
    .replace(/^#{1,6}\s*/, '')
    .replace(/^[-*•]\s*/, '')
    .trim();

const isJdSectionHeading = (line: string) => JD_SECTION_HEADING_PATTERN.test(normalizeJdLine(line));

const extractLabeledValue = (line: string, labelPattern: string) => {
  const match = normalizeJdLine(line).match(new RegExp(`^(?:${labelPattern})\\s*[:：]\\s*(.+)$`, 'i'));
  return match?.[1]?.trim() || '';
};

const getJobSnapshotParts = (jdText: string) => {
  const rawLines = jdText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const titleLabelPattern = 'job\\s+title|position\\s+title|职位名称|岗位名称|应聘岗位|目标岗位|职位|岗位';
  const companyLabelPattern = 'company|公司名称|公司';
  const explicitTitle = rawLines.map((line) => extractLabeledValue(line, titleLabelPattern)).find(Boolean) || '';
  const company = rawLines.map((line) => extractLabeledValue(line, companyLabelPattern)).find(Boolean) || '';
  const firstRawLine = rawLines[0] || '';
  const firstLineIsBullet = /^[-*•]\s*/.test(firstRawLine);
  const firstLineIsLabeled = Boolean(
    extractLabeledValue(firstRawLine, titleLabelPattern) || extractLabeledValue(firstRawLine, companyLabelPattern),
  );
  const firstLineTitle =
    !firstLineIsBullet && !firstLineIsLabeled && !isJdSectionHeading(firstRawLine)
      ? normalizeJdLine(firstRawLine)
      : '';
  const title = explicitTitle || firstLineTitle || 'JD 定制版';

  const requirementLines = rawLines
    .filter((line, index) => !(firstLineTitle && index === 0))
    .filter((line) => !isJdSectionHeading(line))
    .filter((line) => !extractLabeledValue(line, titleLabelPattern))
    .filter((line) => !extractLabeledValue(line, companyLabelPattern))
    .map(normalizeJdLine)
    .filter(Boolean);

  return {
    title,
    company,
    requirementLines,
    titleSource: explicitTitle ? 'explicit-field' : firstLineTitle ? 'first-line' : 'fallback',
  };
};

export const createJobSnapshotFromText = (jdText: string, timestamp = new Date().toISOString()): JobSnapshot => {
  const { title, company, requirementLines, titleSource } = getJobSnapshotParts(jdText);

  return JobSnapshotSchema.parse({
    id: stableId('job', [jdText, timestamp]),
    title,
    company,
    description: jdText,
    requirements: requirementLines.map((line, index) => ({
      id: stableId('requirement', [line, index]),
      text: line,
      metadata: {
        source: 'mock-jd-text',
        index,
      },
    })),
    metadata: {
      createdAt: timestamp,
      parser: 'deterministic-mock',
      titleSource,
    },
  });
};

const collectEvidence = (masterResume: MasterResume) => [
  ...masterResume.skills.map((skill) => ({
    id: skill.id,
    text: skill.name,
    type: 'skill',
  })),
  ...masterResume.experiences.flatMap((experience) => [
    {
      id: experience.id,
      text: [experience.company, experience.title].join(' '),
      type: 'experience',
    },
    ...experience.bullets.map((bullet) => ({
      id: bullet.id,
      text: bullet.text,
      type: 'bullet',
    })),
  ]),
  ...masterResume.projects.flatMap((project) => [
    {
      id: project.id,
      text: [project.name, project.role, project.description].join(' '),
      type: 'project',
    },
    ...project.bullets.map((bullet) => ({
      id: bullet.id,
      text: bullet.text,
      type: 'bullet',
    })),
  ]),
];

const findMatches = (masterResume: MasterResume, jobSnapshot: JobSnapshot): RequirementMatch[] => {
  const evidence = collectEvidence(masterResume);

  return jobSnapshot.requirements.map((requirement) => {
    const requirementTerms = tokenize(requirement.text);
    const matched = evidence
      .map((item) => {
        const evidenceTerms = tokenize(item.text);
        const matchedTerms = requirementTerms.filter((term) => evidenceTerms.includes(term));
        return {
          item,
          matchedTerms,
        };
      })
      .filter((match) => match.matchedTerms.length > 0);

    return {
      requirementId: requirement.id,
      requirementText: requirement.text,
      matchedTargetIds: matched.map((match) => match.item.id),
      matchedTerms: Array.from(new Set(matched.flatMap((match) => match.matchedTerms))),
    };
  });
};

const createPatches = (matches: RequirementMatch[], masterResume: MasterResume): ResumePatch[] => {
  const evidenceById = new Map(collectEvidence(masterResume).map((item) => [item.id, item.text]));
  const requirementsByTargetId = new Map<string, Set<string>>();

  for (const match of matches) {
    for (const targetId of match.matchedTargetIds) {
      if (!evidenceById.has(targetId)) continue;

      const linkedRequirementIds = requirementsByTargetId.get(targetId) ?? new Set<string>();
      linkedRequirementIds.add(match.requirementId);
      requirementsByTargetId.set(targetId, linkedRequirementIds);
    }
  }

  const emphasisPatches = Array.from(requirementsByTargetId.entries()).map(([targetId, requirementIds]) => {
    const originalText = evidenceById.get(targetId) ?? '';
    const linkedRequirementIds = Array.from(requirementIds);
    const patchId = stableId('patch', [targetId, ...linkedRequirementIds, originalText]);

    return ResumePatchSchema.parse({
      id: patchId,
      operation: 'emphasize',
      targetId,
      originalText,
      proposedText: originalText,
      reason: `Existing resume evidence matches ${linkedRequirementIds.length} JD requirement(s).`,
      linkedRequirementIds,
      sourceEvidenceIds: [targetId],
      requiresConfirmation: false,
      riskLevel: 'low',
    });
  });

  const matchedSkillIds = new Set(
    masterResume.skills.filter((skill) => requirementsByTargetId.has(skill.id)).map((skill) => skill.id),
  );
  const deemphasisPatches =
    matchedSkillIds.size > 0
      ? masterResume.skills
          .filter((skill) => !matchedSkillIds.has(skill.id))
          .map((skill) => {
            const patchId = stableId('patch', [skill.id, 'deemphasize', skill.name]);
            return ResumePatchSchema.parse({
              id: patchId,
              operation: 'deemphasize',
              targetId: skill.id,
              originalText: skill.name,
              proposedText: skill.name,
              reason: 'Skill has no direct match in this JD and is omitted only from the tailored snapshot.',
              linkedRequirementIds: [],
              sourceEvidenceIds: [skill.id],
              requiresConfirmation: false,
              riskLevel: 'low',
            });
          })
      : [];

  return [...emphasisPatches, ...deemphasisPatches];
};

const rankByRelevance = <T>(items: T[], getScore: (item: T) => number) =>
  items
    .map((item, index) => ({ item, index, score: getScore(item) }))
    .sort((first, second) => second.score - first.score || first.index - second.index)
    .map(({ item }) => item);

export const applyPatchesToMasterResume = (masterResume: MasterResume, patches: ResumePatch[]): MasterResume => {
  const parsedMasterResume = MasterResumeSchema.parse(masterResume);
  const parsedPatches = patches.map((patch) => ResumePatchSchema.parse(patch));
  const relevanceByTargetId = new Map(
    parsedPatches
      .filter((patch) => patch.operation === 'emphasize' || patch.operation === 'reorder')
      .map((patch) => [patch.targetId, Math.max(1, patch.linkedRequirementIds.length)] as const),
  );
  const deemphasizedTargetIds = new Set(
    parsedPatches.filter((patch) => patch.operation === 'deemphasize').map((patch) => patch.targetId),
  );
  const relevance = (targetId: string) => relevanceByTargetId.get(targetId) ?? 0;

  return MasterResumeSchema.parse({
    ...parsedMasterResume,
    experiences: rankByRelevance(
      parsedMasterResume.experiences.map((experience) => ({
        ...experience,
        bullets: rankByRelevance(experience.bullets, (bullet) => relevance(bullet.id)),
      })),
      (experience) =>
        relevance(experience.id) + experience.bullets.reduce((score, bullet) => score + relevance(bullet.id), 0),
    ),
    projects: rankByRelevance(
      parsedMasterResume.projects.map((project) => ({
        ...project,
        bullets: rankByRelevance(project.bullets, (bullet) => relevance(bullet.id)),
      })),
      (project) => relevance(project.id) + project.bullets.reduce((score, bullet) => score + relevance(bullet.id), 0),
    ),
    skills: rankByRelevance(
      parsedMasterResume.skills.filter((skill) => !deemphasizedTargetIds.has(skill.id)),
      (skill) => relevance(skill.id),
    ),
  });
};

export const analyzeMockFit = (
  masterResume: MasterResume,
  jdText: string,
  timestamp = new Date().toISOString(),
): MockFitAnalysis => {
  const parsedMasterResume = MasterResumeSchema.parse(masterResume);
  const jobSnapshot = createJobSnapshotFromText(jdText, timestamp);
  const requirementMatches = findMatches(parsedMasterResume, jobSnapshot);
  const matchedRequirementCount = requirementMatches.filter((match) => match.matchedTargetIds.length > 0).length;
  const score = jobSnapshot.requirements.length
    ? Math.round((matchedRequirementCount / jobSnapshot.requirements.length) * 100)
    : 0;
  const patches = createPatches(requirementMatches, parsedMasterResume);
  const tailoredSnapshot = applyPatchesToMasterResume(parsedMasterResume, patches);
  const hasVisibleChanges = JSON.stringify(tailoredSnapshot) !== JSON.stringify(parsedMasterResume);

  return {
    jobSnapshot,
    score,
    requirementMatches,
    patches,
    hasVisibleChanges,
  };
};

export const createTailoredVersionFromMockAnalysis = (
  masterResume: MasterResume,
  jdText: string,
  timestamp = new Date().toISOString(),
): { analysis: MockFitAnalysis; tailoredVersion: TailoredResumeVersion } => {
  const analysis = analyzeMockFit(masterResume, jdText, timestamp);
  const resumeSnapshot = applyPatchesToMasterResume(masterResume, analysis.patches);

  const tailoredVersion = TailoredResumeVersionSchema.parse({
    id: stableId('tailored', [masterResume.id, jdText, timestamp]),
    masterResumeId: masterResume.id,
    jobSnapshot: analysis.jobSnapshot,
    resumeSnapshot,
    patches: analysis.patches,
    createdAt: timestamp,
    updatedAt: timestamp,
    status: 'draft',
  });

  return {
    analysis,
    tailoredVersion,
  };
};
