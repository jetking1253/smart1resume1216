import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { DEFAULT_RESUME_LAYOUT, DEFAULT_RESUME_SECTION_ORDER, getResumeFontOption } from '../constants';
import type { Education, Experience, Project, ResumeData, ResumeLayoutSettings, ResumeSectionKey } from '../types';
import { buildSkillGroups } from '../parsers/skillPresentation';
import { saveGeneratedFile } from './saveFile';

const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const A4_WIDTH_TWIP = 11906;
const A4_HEIGHT_TWIP = 16838;
const BLUE = '2563EB';
const TEXT = '334155';
const HEADING = '0F172A';
const MUTED = '64748B';
const WORD_CJK_FONT = 'Noto Sans SC';
let embeddedWordFontPromise: Promise<Uint8Array> | null = null;
let embeddedWordIconsPromise: Promise<WordSectionIconData> | null = null;

type WordSectionIconKey = Exclude<ResumeSectionKey, `custom:${string}`> | 'custom';
export type WordSectionIconData = Partial<Record<WordSectionIconKey, Uint8Array>>;

const wordSectionIconPaths: Record<WordSectionIconKey, string> = {
  personal: '/resume-icons/personal.png',
  summary: '/resume-icons/summary.png',
  experience: '/resume-icons/experience.png',
  projects: '/resume-icons/projects.png',
  education: '/resume-icons/education.png',
  skills: '/resume-icons/skills.png',
  custom: '/resume-icons/custom.png',
};

export const wordFileNameFromPdfName = (fileName: string) =>
  fileName
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.pdf$/i, '.docx')
    .replace(/\.docx?$/i, '.docx');

const halfPoints = (layout: ResumeLayoutSettings, multiplier = 1) =>
  Math.max(14, Math.round(layout.baseFontSize * multiplier * 1.5));

const lineTwips = (layout: ResumeLayoutSettings, multiplier = 1) =>
  Math.round(layout.baseFontSize * multiplier * layout.lineHeight * 15);

const spacingAfter = (layout: ResumeLayoutSettings, scale = 0.5) =>
  Math.round(layout.sectionSpacing * scale * 15);

const latinWordFontAttributes = (layout: ResumeLayoutSettings) => {
  const option = getResumeFontOption(layout.fontFamily);
  return {
    ascii: option.wordFont,
    hAnsi: option.wordFont,
    eastAsia: option.wordEastAsiaFont,
    cs: option.wordFont,
  };
};

const cjkWordFontAttributes = {
  ascii: WORD_CJK_FONT,
  hAnsi: WORD_CJK_FONT,
  eastAsia: WORD_CJK_FONT,
  cs: WORD_CJK_FONT,
};

const loadEmbeddedWordFont = () => {
  if (typeof window === 'undefined') return Promise.resolve<Uint8Array | null>(null);
  if (!embeddedWordFontPromise) {
    embeddedWordFontPromise = fetch('/fonts/NotoSansSC-Regular.woff').then(async (response) => {
      if (!response.ok) throw new Error(`中文字体加载失败 (${response.status})`);
      return new Uint8Array(await response.arrayBuffer());
    });
  }
  return embeddedWordFontPromise;
};

const loadEmbeddedWordIcons = () => {
  if (typeof window === 'undefined') return Promise.resolve<WordSectionIconData | null>(null);
  if (!embeddedWordIconsPromise) {
    embeddedWordIconsPromise = Promise.all(
      Object.entries(wordSectionIconPaths).map(async ([key, iconPath]) => {
        const response = await fetch(iconPath);
        if (!response.ok) throw new Error(`栏目图标加载失败 (${response.status})`);
        return [key as WordSectionIconKey, new Uint8Array(await response.arrayBuffer())] as const;
      }),
    ).then((entries) => Object.fromEntries(entries) as WordSectionIconData);
  }
  return embeddedWordIconsPromise;
};

const noBorders = {
  top: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' },
};

const cellMargins = { top: 0, right: 0, bottom: 0, left: 0 };

const textRuns = (
  text: string,
  layout: ResumeLayoutSettings,
  options: { bold?: boolean; color?: string; size?: number } = {},
) => {
  const chunks = text.match(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+|[^\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+/g) || [''];

  return chunks.map(
    (chunk) =>
      new TextRun({
        text: chunk,
        font: /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(chunk)
          ? cjkWordFontAttributes
          : latinWordFontAttributes(layout),
        bold: options.bold,
        color: options.color || TEXT,
        size: options.size || halfPoints(layout),
      }),
  );
};

const paragraph = (
  text: string,
  layout: ResumeLayoutSettings,
  options: {
    bold?: boolean;
    color?: string;
    size?: number;
    after?: number;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    keepNext?: boolean;
    keepLines?: boolean;
  } = {},
) =>
  new Paragraph({
    children: textRuns(text, layout, options),
    alignment: options.alignment,
    keepNext: options.keepNext,
    keepLines: options.keepLines,
    spacing: {
      after: options.after ?? 80,
      line: lineTwips(layout),
    },
  });

const sectionIconFallbacks: Record<WordSectionIconKey, string> = {
  personal: '●',
  summary: '▤',
  experience: '▣',
  projects: '◇',
  education: '◈',
  skills: '◆',
  custom: '▤',
};

const sectionHeading = (
  text: string,
  layout: ResumeLayoutSettings,
  iconKey: WordSectionIconKey,
  iconData?: Uint8Array,
) =>
  new Paragraph({
    children: [
      ...(iconData
        ? [
            new ImageRun({
              type: 'png',
              data: iconData,
              transformation: { width: 15, height: 15 },
              altText: {
                title: `${text}图标`,
                description: `${text}栏目图标`,
                name: `${iconKey}-section-icon`,
              },
            }),
          ]
        : textRuns(sectionIconFallbacks[iconKey], layout, {
            bold: true,
            color: BLUE,
            size: halfPoints(layout, 1.05),
          })),
      ...textRuns(`  ${text}`, layout, {
        bold: true,
        color: HEADING,
        size: halfPoints(layout, 1.25),
      }),
    ],
    border: {
      bottom: {
        style: BorderStyle.SINGLE,
        size: 5,
        color: 'DCE6F1',
        space: 4,
      },
    },
    spacing: {
      after: 140,
      line: lineTwips(layout),
    },
  });

const moduleTable = (children: Array<Paragraph | Table>, layout: ResumeLayoutSettings) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    margins: cellMargins,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: noBorders,
            margins: cellMargins,
            children: [...children, paragraph('', layout, { after: spacingAfter(layout, 0.75) })],
          }),
        ],
      }),
    ],
  });

const bulletParagraphs = (value: string, layout: ResumeLayoutSettings) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(
      (line) =>
        new Paragraph({
          children: textRuns(line.replace(/^[-*]\s+/, ''), layout),
          bullet: { level: 0 },
          spacing: { after: 80, line: lineTwips(layout) },
        }),
    );

const formatDateRange = (startDate: string, endDate: string, current: boolean) => {
  if (!startDate && !endDate && !current) return '';
  return `${startDate}${startDate || endDate || current ? ' - ' : ''}${current ? '至今' : endDate}`;
};

const entryHeaderTable = (
  title: string,
  subtitle: string,
  dateText: string,
  layout: ResumeLayoutSettings,
) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    margins: cellMargins,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 72, type: WidthType.PERCENTAGE },
            borders: noBorders,
            margins: cellMargins,
            children: [
              paragraph(title || '未命名', layout, { bold: true, color: HEADING, size: halfPoints(layout, 1.08), after: 40 }),
              subtitle ? paragraph(subtitle, layout, { color: BLUE, after: 40 }) : new Paragraph(''),
            ],
          }),
          new TableCell({
            width: { size: 28, type: WidthType.PERCENTAGE },
            borders: noBorders,
            margins: cellMargins,
            children: [
              paragraph(dateText, layout, {
                color: MUTED,
                size: halfPoints(layout, 0.9),
                after: 40,
                alignment: AlignmentType.RIGHT,
              }),
            ],
          }),
        ],
      }),
    ],
  });

const entryBlockContent = (
  title: string,
  subtitle: string,
  dateText: string,
  description: string,
  layout: ResumeLayoutSettings,
) => [
  entryHeaderTable(title, subtitle, dateText, layout),
  ...bulletParagraphs(description, layout),
  paragraph('', layout, { after: 60 }),
];

const renderExperience = (items: Experience[], layout: ResumeLayoutSettings) =>
  items.flatMap((item) =>
    entryBlockContent(
      item.company,
      item.role,
      formatDateRange(item.startDate, item.endDate, item.current),
      item.description,
      layout,
    ),
  );

const renderProjects = (items: Project[], layout: ResumeLayoutSettings) =>
  items.flatMap((item) =>
    entryBlockContent(
      item.name,
      item.role,
      formatDateRange(item.startDate, item.endDate, item.current),
      item.description,
      layout,
    ),
  );

const renderEducation = (items: Education[], layout: ResumeLayoutSettings) =>
  items.map((item) => entryHeaderTable(item.school || '学校', item.degree, item.year, layout));

const renderSkills = (skills: string[], layout: ResumeLayoutSettings) => [
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    margins: cellMargins,
    rows: buildSkillGroups(skills).map(
      (group) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 24, type: WidthType.PERCENTAGE },
              borders: noBorders,
              margins: cellMargins,
              children: [paragraph(group.name, layout, { bold: true, color: HEADING, after: 80 })],
            }),
            new TableCell({
              width: { size: 76, type: WidthType.PERCENTAGE },
              borders: noBorders,
              margins: cellMargins,
              children: [paragraph(group.skills.join('、'), layout, { color: TEXT, after: 80 })],
            }),
          ],
        }),
    ),
  }),
];

const renderCustomSection = (
  title: string,
  content: string,
  layout: ResumeLayoutSettings,
  iconData?: Uint8Array,
) => [
  sectionHeading(title || '自定义模块', layout, 'custom', iconData),
  ...content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => paragraph(line, layout, { after: 80 })),
];

const sectionTitle = (section: ResumeSectionKey, data: ResumeData) => {
  if (!section.startsWith('custom:')) return '';
  return data.customSections.find((item) => `custom:${item.id}` === section)?.title || '自定义模块';
};

const personalContactTable = (data: ResumeData, layout: ResumeLayoutSettings) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    margins: cellMargins,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          [data.personal.phone ? `电话: ${data.personal.phone}` : '', 28],
          [data.personal.email ? `邮箱: ${data.personal.email}` : '', 44],
          [data.personal.location ? `地点: ${data.personal.location}` : '', 28],
        ].map(
          ([text, width]) =>
            new TableCell({
              width: { size: width as number, type: WidthType.PERCENTAGE },
              borders: noBorders,
              margins: cellMargins,
              children: [
                paragraph(text as string, layout, {
                  color: MUTED,
                  size: halfPoints(layout, 0.95),
                  after: spacingAfter(layout, 0.4),
                }),
              ],
            }),
        ),
      }),
    ],
  });

const renderPersonal = (data: ResumeData, layout: ResumeLayoutSettings, iconData?: Uint8Array) => [
  sectionHeading('个人信息', layout, 'personal', iconData),
  paragraph(data.personal.fullName || '姓名', layout, {
    bold: true,
    color: HEADING,
    size: halfPoints(layout, 1.9),
    after: 80,
  }),
  paragraph(data.personal.jobTitle || '目标岗位', layout, {
    color: BLUE,
    size: halfPoints(layout, 1.18),
    after: 100,
  }),
  personalContactTable(data, layout),
];

const renderSection = (
  section: ResumeSectionKey,
  data: ResumeData,
  layout: ResumeLayoutSettings,
  icons: WordSectionIconData,
) => {
  switch (section) {
    case 'personal':
      return [moduleTable(renderPersonal(data, layout, icons.personal), layout)];
    case 'summary':
      return data.personal.summary
        ? [
            moduleTable(
              [
                sectionHeading('个人总结', layout, 'summary', icons.summary),
                ...data.personal.summary
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => paragraph(line, layout, { after: spacingAfter(layout, 0.35) })),
              ],
              layout,
            ),
          ]
        : [];
    case 'experience':
      return data.experience.length
        ? [moduleTable([sectionHeading('工作经历', layout, 'experience', icons.experience), ...renderExperience(data.experience, layout)], layout)]
        : [];
    case 'projects':
      return data.projects.length
        ? [moduleTable([sectionHeading('项目经历', layout, 'projects', icons.projects), ...renderProjects(data.projects, layout)], layout)]
        : [];
    case 'education':
      return data.education.length
        ? [moduleTable([sectionHeading('教育经历', layout, 'education', icons.education), ...renderEducation(data.education, layout)], layout)]
        : [];
    case 'skills':
      return buildSkillGroups(data.skills).length
        ? [moduleTable([sectionHeading('专业技能', layout, 'skills', icons.skills), ...renderSkills(data.skills, layout)], layout)]
        : [];
    default: {
      const customSection = data.customSections.find((item) => `custom:${item.id}` === section);
      return customSection
        ? [moduleTable(renderCustomSection(sectionTitle(section, data), customSection.content, layout, icons.custom), layout)]
        : [];
    }
  }
};

export const buildWordDocument = (
  data: ResumeData,
  layout: ResumeLayoutSettings = DEFAULT_RESUME_LAYOUT,
  embeddedFontData?: Uint8Array | null,
  embeddedSectionIcons: WordSectionIconData = {},
) => {
  const sectionOrder = layout.sectionOrder || DEFAULT_RESUME_SECTION_ORDER;
  const hiddenSections = layout.hiddenSections || [];
  const children: Array<Paragraph | Table> = [];

  for (const section of sectionOrder) {
    if (hiddenSections.includes(section)) continue;
    children.push(...renderSection(section, data, layout, embeddedSectionIcons));
  }

  return new Document({
    creator: 'SmartResume',
    description: 'Generated by SmartResume',
    title: `${data.personal.fullName || 'Resume'} - Resume`,
    fonts: embeddedFontData
      ? [
          {
            name: WORD_CJK_FONT,
            data: embeddedFontData as unknown as Buffer,
          },
        ]
      : undefined,
    styles: {
      default: {
        document: {
          run: {
            font: cjkWordFontAttributes,
            size: halfPoints(layout),
            color: TEXT,
          },
          paragraph: {
            spacing: {
              line: lineTwips(layout),
            },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIP,
              height: A4_HEIGHT_TWIP,
            },
            margin: {
              top: 720,
              right: 820,
              bottom: 720,
              left: 820,
            },
          },
        },
        children,
      },
    ],
  });
};

export const createWordDocumentBlob = async (
  data: ResumeData,
  layout: ResumeLayoutSettings = DEFAULT_RESUME_LAYOUT,
  embeddedFontData?: Uint8Array | null,
  embeddedSectionIcons?: WordSectionIconData | null,
) => {
  const [fontData, iconData] = await Promise.all([
    embeddedFontData === undefined ? loadEmbeddedWordFont() : Promise.resolve(embeddedFontData),
    embeddedSectionIcons === undefined ? loadEmbeddedWordIcons() : Promise.resolve(embeddedSectionIcons),
  ]);
  const blob = await Packer.toBlob(buildWordDocument(data, layout, fontData, iconData || {}));
  return blob.type === DOCX_MIME_TYPE ? blob : new Blob([blob], { type: DOCX_MIME_TYPE });
};

export const saveWordDocumentBlob = async (blob: Blob, fileName: string) => {
  await saveGeneratedFile({
    fileName: wordFileNameFromPdfName(fileName),
    mimeType: DOCX_MIME_TYPE,
    extensions: ['.docx'],
    description: 'Word document',
    generateBlob: async () => blob,
  });
};

export const downloadWordDocument = async (
  data: ResumeData,
  fileName: string,
  layout: ResumeLayoutSettings = DEFAULT_RESUME_LAYOUT,
) => {
  await saveGeneratedFile({
    fileName: wordFileNameFromPdfName(fileName),
    mimeType: DOCX_MIME_TYPE,
    extensions: ['.docx'],
    description: 'Word document',
    generateBlob: () => createWordDocumentBlob(data, layout),
  });
};
