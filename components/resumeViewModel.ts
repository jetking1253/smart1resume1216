import { DEFAULT_RESUME_SECTION_ORDER } from '../constants';
import { buildSkillGroups } from '../parsers/skillPresentation';
import { masterResumeToLegacyResumeData, type ResumeWorkspaceV1 } from '../schemas/resumeWorkspace';
import type { ResumeData, ResumeLayoutSettings, ResumeLocale, ResumeSectionKey } from '../types';
import { resolveResumePdfFont, type ResumePdfFontDescriptor } from './resumePdfFontConfig';

export const RESUME_PDF_TEMPLATE_VERSION = 'smartresume-fixed-a4-v2';

export interface SelectedResumeVersion {
  readonly id: string;
  readonly label: string;
  readonly data: ResumeData;
}

export interface ResumeViewModelInput {
  readonly data: ResumeData;
  readonly layout: ResumeLayoutSettings;
  readonly resumeVersionId: string;
  readonly resumeVersionLabel: string;
  readonly locale?: ResumeLocale;
  readonly templateVersion?: string;
}

interface BaseSectionViewModel {
  readonly key: ResumeSectionKey;
  readonly title: string;
  readonly icon: 'personal' | 'summary' | 'experience' | 'projects' | 'education' | 'skills' | 'custom';
}

export interface PersonalSectionViewModel extends BaseSectionViewModel {
  readonly kind: 'personal';
  readonly fullName: string;
  readonly jobTitle: string;
  readonly contacts: readonly string[];
  readonly photoUrl: string | null;
}

export interface SummarySectionViewModel extends BaseSectionViewModel {
  readonly kind: 'summary';
  readonly text: string;
}

export interface TimelineEntryViewModel {
  readonly id: string;
  readonly heading: string;
  readonly subheading: string;
  readonly dateRange: string;
  readonly lines: readonly string[];
}

export interface TimelineSectionViewModel extends BaseSectionViewModel {
  readonly kind: 'experience' | 'projects';
  readonly entries: readonly TimelineEntryViewModel[];
}

export interface EducationEntryViewModel {
  readonly id: string;
  readonly school: string;
  readonly degree: string;
  readonly year: string;
}

export interface EducationSectionViewModel extends BaseSectionViewModel {
  readonly kind: 'education';
  readonly entries: readonly EducationEntryViewModel[];
}

export interface SkillGroupViewModel {
  readonly name: string;
  readonly skills: readonly string[];
}

export interface SkillsSectionViewModel extends BaseSectionViewModel {
  readonly kind: 'skills';
  readonly groups: readonly SkillGroupViewModel[];
  readonly separator: string;
}

export interface CustomSectionViewModel extends BaseSectionViewModel {
  readonly kind: 'custom';
  readonly lines: readonly string[];
}

export type ResumeSectionViewModel =
  | PersonalSectionViewModel
  | SummarySectionViewModel
  | TimelineSectionViewModel
  | EducationSectionViewModel
  | SkillsSectionViewModel
  | CustomSectionViewModel;

export interface ResumeViewModel {
  readonly resumeVersionId: string;
  readonly resumeVersionLabel: string;
  readonly locale: ResumeLocale;
  readonly templateVersion: string;
  readonly documentTitle: string;
  readonly author: string;
  readonly font: ResumePdfFontDescriptor;
  readonly layout: Readonly<ResumeLayoutSettings>;
  readonly sections: readonly ResumeSectionViewModel[];
}

export interface ResumePdfSnapshot {
  readonly contentHash: string;
  readonly resumeVersionId: string;
  readonly resumeVersionLabel: string;
  readonly locale: ResumeLocale;
  readonly templateVersion: string;
  readonly viewModel: ResumeViewModel;
}

const customSectionKey = (id: string): ResumeSectionKey => `custom:${id}`;

export const getAvailableResumeSections = (data: ResumeData): ResumeSectionKey[] => [
  ...DEFAULT_RESUME_SECTION_ORDER,
  ...data.customSections.map((section) => customSectionKey(section.id)),
];

export const normalizeResumeSectionOrder = (
  order: readonly ResumeSectionKey[],
  available: readonly ResumeSectionKey[],
) => [
  ...order.filter((section, index) => available.includes(section) && order.indexOf(section) === index),
  ...available.filter((section) => !order.includes(section)),
];

export const normalizeHiddenResumeSections = (
  hidden: readonly ResumeSectionKey[],
  available: readonly ResumeSectionKey[],
) => hidden.filter((section, index) => available.includes(section) && hidden.indexOf(section) === index);

export const selectResumeVersionForPdf = (
  masterData: ResumeData,
  workspace: ResumeWorkspaceV1 | null,
  selectedVersionId: string,
): SelectedResumeVersion => {
  if (selectedVersionId === 'master') {
    return { id: 'master', label: 'Master Resume', data: masterData };
  }

  const tailoredVersion = workspace?.tailoredVersions.find((version) => version.id === selectedVersionId);
  if (!tailoredVersion) {
    throw new Error(`所选简历版本“${selectedVersionId}”不存在，已阻止生成 PDF。`);
  }

  return {
    id: tailoredVersion.id,
    label: tailoredVersion.jobSnapshot?.title || tailoredVersion.id,
    data: masterResumeToLegacyResumeData(tailoredVersion.resumeSnapshot),
  };
};

const PDF_COPY = {
  'zh-CN': {
    phone: '电话',
    email: '邮箱',
    location: '地点',
    present: '至今',
    personal: '个人信息',
    summary: '个人总结',
    experience: '工作经历',
    projects: '项目经历',
    education: '教育经历',
    skills: '专业技能',
    nameFallback: '姓名',
    roleFallback: '目标岗位',
    companyFallback: '公司',
    positionFallback: '职位',
    projectFallback: '项目',
    schoolFallback: '学校',
    customFallback: '自定义模块',
    skillSeparator: '、',
    skillGroups: {
      '编程/脚本': '编程/脚本',
      前端技术: '前端技术',
      '后端/数据': '后端/数据',
      'EDA/CAD': 'EDA/CAD',
      '工程化/测试': '工程化/测试',
      '工具/平台': '工具/平台',
      其他专业技能: '其他专业技能',
    },
  },
  'en-US': {
    phone: 'Phone',
    email: 'Email',
    location: 'Location',
    present: 'Present',
    personal: 'Personal Information',
    summary: 'Professional Summary',
    experience: 'Experience',
    projects: 'Projects',
    education: 'Education',
    skills: 'Skills',
    nameFallback: 'Name',
    roleFallback: 'Target Role',
    companyFallback: 'Company',
    positionFallback: 'Position',
    projectFallback: 'Project',
    schoolFallback: 'School',
    customFallback: 'Custom Section',
    skillSeparator: ', ',
    skillGroups: {
      '编程/脚本': 'Programming / Scripting',
      前端技术: 'Frontend',
      '后端/数据': 'Backend / Data',
      'EDA/CAD': 'EDA / CAD',
      '工程化/测试': 'Engineering / Testing',
      '工具/平台': 'Tools / Platforms',
      其他专业技能: 'Other Professional Skills',
    },
  },
} as const;

const formatDateRange = (
  startDate: string,
  endDate: string,
  current: boolean,
  locale: ResumeLocale,
) => {
  if (!startDate && !endDate && !current) return '';
  const end = current ? PDF_COPY[locale].present : endDate;
  return [startDate, end].filter(Boolean).join(' - ');
};

const paragraphLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*]\s+/, ''))
    .filter((line) => Boolean(line) && !/^[-_*]{3,}$/.test(line));

const pdfText = (value: string) =>
  value
    .replace(/\u200B/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();

const buildSection = (
  section: ResumeSectionKey,
  data: ResumeData,
  locale: ResumeLocale,
): ResumeSectionViewModel | null => {
  const copy = PDF_COPY[locale];

  switch (section) {
    case 'personal': {
      const contacts = [
        data.personal.phone ? `${copy.phone}: ${data.personal.phone}` : '',
        data.personal.email ? `${copy.email}: ${data.personal.email}` : '',
        data.personal.location ? `${copy.location}: ${pdfText(data.personal.location)}` : '',
      ].filter(Boolean);
      return {
        key: section,
        kind: 'personal',
        title: copy.personal,
        icon: 'personal',
        fullName: pdfText(data.personal.fullName || copy.nameFallback),
        jobTitle: pdfText(data.personal.jobTitle || copy.roleFallback),
        contacts,
        photoUrl: data.personal.photoUrl,
      };
    }
    case 'summary':
      return data.personal.summary
        ? {
            key: section,
            kind: 'summary',
            title: copy.summary,
            icon: 'summary',
            text: pdfText(paragraphLines(data.personal.summary).join(' ')),
          }
        : null;
    case 'experience':
      return data.experience.length
        ? {
            key: section,
            kind: 'experience',
            title: copy.experience,
            icon: 'experience',
            entries: data.experience.map((entry) => ({
              id: entry.id,
              heading: pdfText(entry.company || copy.companyFallback),
              subheading: pdfText(entry.role || copy.positionFallback),
              dateRange: formatDateRange(entry.startDate, entry.endDate, entry.current, locale),
              lines: paragraphLines(entry.description).map(pdfText),
            })),
          }
        : null;
    case 'projects':
      return data.projects.length
        ? {
            key: section,
            kind: 'projects',
            title: copy.projects,
            icon: 'projects',
            entries: data.projects.map((entry) => ({
              id: entry.id,
              heading: pdfText(entry.name || copy.projectFallback),
              subheading: pdfText(entry.role),
              dateRange: formatDateRange(entry.startDate, entry.endDate, entry.current, locale),
              lines: paragraphLines(entry.description).map(pdfText),
            })),
          }
        : null;
    case 'education':
      return data.education.length
        ? {
            key: section,
            kind: 'education',
            title: copy.education,
            icon: 'education',
            entries: data.education.map((entry) => ({
              id: entry.id,
              school: pdfText(entry.school || copy.schoolFallback),
              degree: pdfText(entry.degree),
              year: entry.year,
            })),
          }
        : null;
    case 'skills': {
      const groups = buildSkillGroups(data.skills).map((group) => ({
        name: pdfText(copy.skillGroups[group.name as keyof typeof copy.skillGroups] || group.name),
        skills: group.skills.map(pdfText),
      }));
      return groups.length
        ? {
            key: section,
            kind: 'skills',
            title: copy.skills,
            icon: 'skills',
            groups,
            separator: copy.skillSeparator,
          }
        : null;
    }
    default: {
      const custom = data.customSections.find((item) => customSectionKey(item.id) === section);
      return custom
        ? {
            key: section,
            kind: 'custom',
            title: pdfText(custom.title || copy.customFallback),
            icon: 'custom',
            lines: paragraphLines(custom.content).map(pdfText),
          }
        : null;
    }
  }
};

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach(deepFreeze);
  }
  return value;
};

export const stableSerialize = (value: unknown): string => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`)
    .join(',')}}`;
};

export const stableContentHash = (value: unknown) => {
  const serialized = stableSerialize(value);
  let hash = 0x811c9dc5;
  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a32-${(hash >>> 0).toString(16).padStart(8, '0')}`;
};

export const buildResumeViewModel = ({
  data,
  layout,
  resumeVersionId,
  resumeVersionLabel,
  locale = 'zh-CN',
  templateVersion = RESUME_PDF_TEMPLATE_VERSION,
}: ResumeViewModelInput): ResumeViewModel => {
  const availableSections = getAvailableResumeSections(data);
  const sectionOrder = normalizeResumeSectionOrder(layout.sectionOrder, availableSections);
  const hiddenSections = normalizeHiddenResumeSections(layout.hiddenSections, availableSections);
  const normalizedLayout: ResumeLayoutSettings = {
    ...layout,
    sectionOrder,
    hiddenSections,
  };
  const sections = sectionOrder
    .filter((section) => !hiddenSections.includes(section))
    .map((section) => buildSection(section, data, locale))
    .filter((section): section is ResumeSectionViewModel => section !== null);

  return deepFreeze({
    resumeVersionId,
    resumeVersionLabel,
    locale,
    templateVersion,
    documentTitle: `${data.personal.fullName || 'Resume'} - ${resumeVersionLabel}`,
    author: data.personal.fullName || 'Smart Resume Builder',
    font: resolveResumePdfFont(layout.fontFamily),
    layout: normalizedLayout,
    sections,
  });
};

export const createResumePdfSnapshot = (input: ResumeViewModelInput): ResumePdfSnapshot => {
  const viewModel = buildResumeViewModel(input);
  return deepFreeze({
    contentHash: stableContentHash(viewModel),
    resumeVersionId: viewModel.resumeVersionId,
    resumeVersionLabel: viewModel.resumeVersionLabel,
    locale: viewModel.locale,
    templateVersion: viewModel.templateVersion,
    viewModel,
  });
};
