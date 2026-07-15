import type { ResumeData } from '../types';
import { ParseResumeInputSchema, type ParseResumeResult, type ResumeParser } from './resumeParser';
import { validateResumeData } from './resumeParser';
import { extractProfessionalSkills } from './skillExtraction';

const sectionAliases: Record<string, string> = {
  summary: 'summary',
  profile: 'summary',
  'professional summary': 'summary',
  '个人总结': 'summary',
  '个人简介': 'summary',
  '专业总结': 'summary',
  '自我评价': 'summary',
  experience: 'experience',
  'work experience': 'experience',
  'professional experience': 'experience',
  'employment history': 'experience',
  'career history': 'experience',
  '工作经历': 'experience',
  '工作经验': 'experience',
  '工作履历': 'experience',
  '职业经历': 'experience',
  '实习经历': 'experience',
  '实践经历': 'experience',
  '相关经历': 'experience',
  '工作及项目经历': 'experience',
  '工作/项目经历': 'experience',
  projects: 'projects',
  project: 'projects',
  'project experience': 'projects',
  '项目经历': 'projects',
  '项目经验': 'projects',
  '项目': 'projects',
  education: 'education',
  '教育背景': 'education',
  '教育经历': 'education',
  '学历背景': 'education',
  '学历': 'education',
  '院校背景': 'education',
  skills: 'skills',
  skill: 'skills',
  '技能': 'skills',
  '技能特长': 'skills',
  '专业技能': 'skills',
  '技术技能': 'skills',
  '技术栈': 'skills',
  '核心技能': 'skills',
  '技能清单': 'skills',
  '工具技能': 'skills',
};

const sectionNames = new Set(Object.keys(sectionAliases));
const HEADING_PREFIX = '@@heading@@';
const BULLET_PREFIX = '@@bullet@@';

const emptyResumeData = (): ResumeData => ({
  personal: {
    fullName: '',
    jobTitle: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    photoUrl: null,
  },
  experience: [],
  projects: [],
  education: [],
  skills: [],
  customSections: [],
});

const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => Boolean(line) && !/^[-*_]{3,}$/.test(line));

const normalizeSectionName = (line: string) =>
  line
    .replace(/^#{1,6}\s*/, '')
    .replace(/^\*\*(.+)\*\*$/, '$1')
    .replace(/[:：]$/, '')
    .trim()
    .toLowerCase();

const canonicalSectionName = (line: string) => {
  const normalized = normalizeSectionName(line);
  return sectionAliases[normalized];
};

const markdownHeadingLevel = (line: string) => line.match(/^(#{1,6})\s+/)?.[1].length || 0;

const isUnknownTopLevelHeading = (line: string) => {
  const level = markdownHeadingLevel(line);
  return level === 2 && !canonicalSectionName(line);
};

const stripMarkdown = (line: string) =>
  line
    .replace(/^#{1,6}\s*/, '')
    .replace(/^[-*]\s+/, '')
    .replace(/\*\*/g, '')
    .trim();

const stripInternalMarker = (line: string) =>
  line.replace(HEADING_PREFIX, '').replace(BULLET_PREFIX, '').trim();

const isMarkedHeading = (line: string) => line.startsWith(HEADING_PREFIX);
const isMarkedBullet = (line: string) => line.startsWith(BULLET_PREFIX);

const groupSections = (lines: string[]) => {
  const sections = new Map<string, string[]>();
  let current = 'header';
  sections.set(current, []);

  for (const line of lines) {
    const sectionName = canonicalSectionName(line);
    const headingLevel = markdownHeadingLevel(line);
    const nestedProjectSkillLabel =
      current === 'projects' &&
      sectionName === 'skills' &&
      headingLevel === 0 &&
      /^(技术栈|工具技能)[:：]?$/i.test(stripMarkdown(line));
    if (sectionName && !nestedProjectSkillLabel) {
      current = sectionName;
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }

    if (isUnknownTopLevelHeading(line)) {
      current = `unclassified:${normalizeSectionName(line)}`;
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }

    const stripped = stripMarkdown(line);
    if ((current === 'experience' || current === 'projects' || current === 'education') && markdownHeadingLevel(line) >= 3) {
      sections.get(current)?.push(`${HEADING_PREFIX}${stripped}`);
      continue;
    }

    if ((current === 'experience' || current === 'projects') && /^[-*]\s+/.test(line)) {
      sections.get(current)?.push(`${BULLET_PREFIX}${stripped}`);
      continue;
    }

    sections.get(current)?.push(stripped);
  }

  return sections;
};

const firstMatch = (lines: string[], pattern: RegExp) => {
  for (const line of lines) {
    const match = line.match(pattern);
    if (match?.[1]) return match[1].trim();
    if (match?.[0]) return match[0].trim();
  }

  return '';
};

const withoutLabel = (line: string) => line.replace(/^[^:：]+[:：]\s*/, '').trim();

const labelValue = (lines: string[], labels: string[]) => {
  const labelPattern = labels.map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const matcher = new RegExp(`^(?:${labelPattern})[:：]\\s*(.+)$`, 'i');
  return firstMatch(lines, matcher);
};

const extractHeader = (lines: string[]) => {
  const email = firstMatch(lines, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phone = firstMatch(lines, /(?:\+?\d[\d\s().-]{6,}\d)/);
  const explicitName = labelValue(lines, ['name', '姓名']);
  const explicitTitle = labelValue(lines, ['title', 'job title', 'target title', '目标岗位', '应聘岗位', '职位', '求职意向']);
  const explicitLocation = labelValue(lines, ['location', '地点', '所在地', '城市']);
  const locationLine = lines.find((line) => /^(location|地点|所在地|城市)[:：]/i.test(line));
  const nameLine = lines.find((line) => {
    const normalized = normalizeSectionName(line);
    return (
      !sectionNames.has(normalized) &&
      !line.includes('@') &&
      !/\d{3,}/.test(line) &&
      !/^(location|地点|所在地|城市|邮箱|电话|手机|name|姓名|title|job title|目标岗位|应聘岗位|职位|求职意向)[:：]/i.test(line)
    );
  });
  const nameIndex = nameLine ? lines.indexOf(nameLine) : -1;
  const titleLine =
    nameIndex >= 0
      ? lines
          .slice(nameIndex + 1)
          .find((line) => !line.includes('@') && !/\d{3,}/.test(line) && !/^location[:：]/i.test(line))
      : '';

  return {
    fullName: explicitName || nameLine || '',
    jobTitle: explicitTitle || titleLine || '',
    email,
    phone,
    location: explicitLocation || (locationLine ? withoutLabel(locationLine) : ''),
  };
};

const extractSummary = (sections: Map<string, string[]>) => {
  const summaryLines = sections.get('summary') || [];
  return summaryLines.join(' ');
};

const normalizeDateValue = (value: string) => {
  const trimmed = value.trim();
  const match = trimmed.match(/((?:19|20)\d{2})(?:[-./年](\d{1,2}))?/);
  if (!match) return trimmed;
  if (!match[2]) return match[1];
  return `${match[1]}-${match[2].padStart(2, '0')}`;
};

const dateToken = String.raw`(?:19|20)\d{2}(?:[-./年]\d{1,2})?`;
const dateRangePattern = new RegExp(
  String.raw`(${dateToken})\s*(?:-|–|—|to|至)\s*(至今|现在|present|current|now|${dateToken})`,
  'i',
);

const extractDateRange = (line: string) => {
  const cleanLine = stripInternalMarker(line);
  const rangeMatch = cleanLine.match(dateRangePattern);
  if (!rangeMatch) {
    return {
      before: cleanLine,
      startDate: '',
      endDate: '',
      current: false,
    };
  }

  const rawStartDate = rangeMatch[1] || '';
  const rawEndDate = rangeMatch[2] || '';
  const current = /present|current|now|至今|现在/i.test(rawEndDate);

  return {
    before: cleanLine.slice(0, rangeMatch.index).replace(/[|｜,，;；:：-]+\s*$/, '').trim(),
    startDate: normalizeDateValue(rawStartDate),
    endDate: current ? '' : normalizeDateValue(rawEndDate),
    current,
  };
};

const parseRoleAndDates = (line: string) => {
  const parsedRange = extractDateRange(line);
  return {
    role: parsedRange.before.replace(/^[|｜,，;；:：-]+/, '').trim() || stripInternalMarker(line),
    startDate: parsedRange.startDate,
    endDate: parsedRange.endDate,
    current: parsedRange.current,
  };
};

const parseCompactExperienceLine = (line: string) => {
  const parsedRange = extractDateRange(line);
  if (!parsedRange.startDate) return null;

  const parts = parsedRange.before
    .split(/\s+\|\s+|｜|[,，;；]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 2) return null;

  return {
    company: parts[0],
    role: parts.slice(1).join(' / '),
    startDate: parsedRange.startDate,
    endDate: parsedRange.endDate,
    current: parsedRange.current,
  };
};

const extractTimelineEntries = (lines: string[], kind: 'experience' | 'project') => {
  const entries: ResumeData['experience'] = [];

  const isExperienceStartAt = (index: number) => {
    const line = lines[index];
    if (!line || isMarkedBullet(line)) return false;
    if (isMarkedHeading(line)) return true;
    if (parseCompactExperienceLine(line)) return true;

    const nextLine = lines[index + 1];
    const nextNextLine = lines[index + 2];
    if (nextLine && !isMarkedBullet(nextLine) && extractDateRange(nextLine).startDate) return true;
    if (
      nextLine &&
      nextNextLine &&
      !isMarkedBullet(nextLine) &&
      !isMarkedBullet(nextNextLine) &&
      extractDateRange(nextNextLine).startDate
    ) {
      return true;
    }

    return false;
  };

  for (let cursor = 0; cursor < lines.length;) {
    const firstLine = lines[cursor] || '';
    const secondLine = lines[cursor + 1] || '';
    const thirdLine = lines[cursor + 2] || '';

    if (!firstLine) {
      cursor += 1;
      continue;
    }

    const compactEntry = parseCompactExperienceLine(firstLine);
    let company = compactEntry?.company || stripInternalMarker(firstLine);
    let role = compactEntry?.role || '';
    let startDate = compactEntry?.startDate || '';
    let endDate = compactEntry?.endDate || '';
    let current = compactEntry?.current || false;
    const descriptionLines: string[] = [];

    let nextCursor = cursor + 1;

    if (!compactEntry) {
      if (extractDateRange(secondLine).startDate) {
        const parsedRole = parseRoleAndDates(secondLine);
        role = parsedRole.role;
        startDate = parsedRole.startDate;
        endDate = parsedRole.endDate;
        current = parsedRole.current;
        nextCursor = cursor + 2;
      } else if (secondLine && extractDateRange(thirdLine).startDate) {
        company = stripInternalMarker(firstLine);
        role = stripInternalMarker(secondLine);
        const parsedDates = extractDateRange(thirdLine);
        startDate = parsedDates.startDate;
        endDate = parsedDates.endDate;
        current = parsedDates.current;
        nextCursor = cursor + 3;
      } else if (kind === 'project' && /^(项目简介|职责|技术栈|项目成果|成果)[:：]?$/i.test(stripInternalMarker(secondLine))) {
        role = '';
        nextCursor = cursor + 1;
      } else {
        role = stripInternalMarker(secondLine);
        nextCursor = cursor + 2;
      }
    }

    while (nextCursor < lines.length) {
      const nextLine = lines[nextCursor];
      if (isExperienceStartAt(nextCursor)) break;
      descriptionLines.push(stripInternalMarker(nextLine));
      nextCursor += 1;
    }

    entries.push({
      id: `mock-${kind === 'experience' ? 'exp' : 'project'}-${entries.length + 1}`,
      company,
      role,
      startDate,
      endDate,
      current,
      description: descriptionLines.join('\n'),
    });
    cursor = Math.max(nextCursor, cursor + 1);
  }

  return entries;
};

const extractExperience = (sections: Map<string, string[]>) =>
  extractTimelineEntries(sections.get('experience') || [], 'experience');

const extractProjects = (sections: Map<string, string[]>): ResumeData['projects'] =>
  extractTimelineEntries(sections.get('projects') || [], 'project').map((entry) => ({
    id: entry.id,
    name: entry.company,
    role: entry.role,
    startDate: entry.startDate,
    endDate: entry.endDate,
    current: entry.current,
    description: entry.description,
  }));

const extractEducation = (sections: Map<string, string[]>) => {
  const lines = sections.get('education') || [];
  const entries: ResumeData['education'] = [];

  const looksLikeSchool = (line: string) =>
    /大学|学院|学校|University|College|Institute|School/i.test(line);
  const looksLikeDegree = (line: string) =>
    /本科|硕士|博士|学士|研究生|专业|学位|B\.?S\.?|M\.?S\.?|Ph\.?D|Bachelor|Master|Degree|Major/i.test(line);
  const yearMatch = (line: string) => line.match(/(?:19|20)\d{2}(?:[-./年]\d{1,2})?/);
  const parseDegreeAndYear = (line: string) => {
    const pipeMatch = line.match(/(.+?)\s+\|\s+(.+)/);
    if (pipeMatch) {
      return {
        degree: pipeMatch[1].trim(),
        year: pipeMatch[2].trim(),
      };
    }

    const year = yearMatch(line)?.[0]?.replace(/[年月.]/g, '-').replace(/-$/, '') || '';
    return {
      degree: year ? line.replace(yearMatch(line)?.[0] || '', '').replace(/[|｜,，;；-]+$/, '').trim() : line,
      year,
    };
  };

  for (let cursor = 0; cursor < lines.length;) {
    const line = stripInternalMarker(lines[cursor] || '');
    if (!line) {
      cursor += 1;
      continue;
    }

    const pipeParts = line.split(/\s+\|\s+|｜/).map((part) => part.trim()).filter(Boolean);
    if (pipeParts.length >= 2 && (looksLikeSchool(pipeParts[0]) || looksLikeDegree(pipeParts[1]))) {
      const year = pipeParts.slice(2).join(' ') || yearMatch(line)?.[0] || '';
      entries.push({
        id: `mock-edu-${entries.length + 1}`,
        school: pipeParts[0],
        degree: pipeParts[1],
        year,
      });
      cursor += 1;
      continue;
    }

    if (!looksLikeSchool(line)) {
      cursor += 1;
      continue;
    }

    const nextLine = stripInternalMarker(lines[cursor + 1] || '');
    const followingLine = stripInternalMarker(lines[cursor + 2] || '');
    const shouldUseNextLine = nextLine && !looksLikeSchool(nextLine);
    const parsedDegree = shouldUseNextLine ? parseDegreeAndYear(nextLine) : parseDegreeAndYear(line);
    const followingYear = shouldUseNextLine && yearMatch(followingLine) ? followingLine : '';

    entries.push({
      id: `mock-edu-${entries.length + 1}`,
      school: line,
      degree: shouldUseNextLine ? parsedDegree.degree : '',
      year: parsedDegree.year || followingYear,
    });
    cursor += shouldUseNextLine ? (followingYear ? 3 : 2) : 1;
  }

  return entries;
};

const extractSkills = (text: string, sections: Map<string, string[]>) =>
  extractProfessionalSkills(text, sections.get('skills') || []);

export const parseResumeTextDeterministically = (text: string): ResumeData => {
  const lines = splitLines(text);
  const sections = groupSections(lines);
  const header = extractHeader(sections.get('header') || lines);

  return validateResumeData({
    personal: {
      ...header,
      summary: extractSummary(sections),
      photoUrl: null,
    },
    experience: extractExperience(sections),
    projects: extractProjects(sections),
    education: extractEducation(sections),
    skills: extractSkills(text, sections),
    customSections: [],
  });
};

export const createMockResumeParser = (): ResumeParser => ({
  name: 'mock',
  async parse(input: unknown): Promise<ParseResumeResult> {
    const parsedInput = ParseResumeInputSchema.parse(input);
    const resumeData = parsedInput.text ? parseResumeTextDeterministically(parsedInput.text) : validateResumeData(emptyResumeData());

    return {
      resumeData,
      parser: 'mock',
    };
  },
});
