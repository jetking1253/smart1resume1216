import { BuiltInResumeSectionKey, ResumeData, ResumeLayoutSettings, ResumeLocale } from './types';

export const RESUME_FONT_OPTIONS = [
  {
    label: '苹方 PingFang SC',
    value: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Arial, sans-serif',
    group: 'zh',
    wordFont: 'PingFang SC',
    wordEastAsiaFont: 'PingFang SC',
  },
  {
    label: '微软雅黑 Microsoft YaHei',
    value: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", Arial, sans-serif',
    group: 'zh',
    wordFont: 'Microsoft YaHei',
    wordEastAsiaFont: 'Microsoft YaHei',
  },
  {
    label: '黑体 SimHei',
    value: 'SimHei, "STHeiti", "PingFang SC", "Noto Sans CJK SC", sans-serif',
    group: 'zh',
    wordFont: 'SimHei',
    wordEastAsiaFont: 'SimHei',
  },
  {
    label: '宋体 SimSun',
    value: 'SimSun, "Songti SC", "Noto Serif CJK SC", serif',
    group: 'zh',
    wordFont: 'SimSun',
    wordEastAsiaFont: 'SimSun',
  },
  {
    label: '楷体 KaiTi',
    value: 'KaiTi, "Kaiti SC", STKaiti, serif',
    group: 'zh',
    wordFont: 'KaiTi',
    wordEastAsiaFont: 'KaiTi',
  },
  {
    label: 'Arial',
    value: 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
    group: 'en',
    wordFont: 'Arial',
    wordEastAsiaFont: 'Arial Unicode MS',
  },
  {
    label: 'Times New Roman',
    value: '"Times New Roman", Georgia, SimSun, "Songti SC", serif',
    group: 'en',
    wordFont: 'Times New Roman',
    wordEastAsiaFont: 'Arial Unicode MS',
  },
  {
    label: 'Calibri',
    value: 'Calibri, Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
    group: 'en',
    wordFont: 'Calibri',
    wordEastAsiaFont: 'Arial Unicode MS',
  },
  {
    label: 'Georgia',
    value: 'Georgia, "Times New Roman", "Songti SC", SimSun, serif',
    group: 'en',
    wordFont: 'Georgia',
    wordEastAsiaFont: 'Arial Unicode MS',
  },
  {
    label: 'Helvetica',
    value: 'Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
    group: 'en',
    wordFont: 'Helvetica',
    wordEastAsiaFont: 'Arial Unicode MS',
  },
] as const;

export const getResumeFontOption = (fontFamily: string) =>
  RESUME_FONT_OPTIONS.find((option) => option.value === fontFamily) || RESUME_FONT_OPTIONS[0];

export const DEFAULT_RESUME_SECTION_ORDER: BuiltInResumeSectionKey[] = [
  'personal',
  'summary',
  'experience',
  'projects',
  'education',
  'skills',
];

export const RESUME_SECTION_LABELS: Record<BuiltInResumeSectionKey, string> = {
  personal: '个人',
  summary: '总结',
  experience: '工作',
  projects: '项目',
  education: '教育',
  skills: '技能',
};

export const DEFAULT_SECTION_LAYOUT = {
  lineHeight: 1.45,
  spacing: 18,
};

export const FIXED_RESUME_LAYOUT: ResumeLayoutSettings = {
  fontFamily: RESUME_FONT_OPTIONS[0].value,
  baseFontSize: 14,
  sectionOrder: [...DEFAULT_RESUME_SECTION_ORDER],
  hiddenSections: [],
  lineHeight: DEFAULT_SECTION_LAYOUT.lineHeight,
  sectionSpacing: DEFAULT_SECTION_LAYOUT.spacing,
  photoSize: 120,
  photoPositionX: 1,
  photoPositionY: 0,
};

// Kept as a compatibility alias for helpers and tests that still accept a layout input.
export const DEFAULT_RESUME_LAYOUT = FIXED_RESUME_LAYOUT;

export const RESUME_LOCALE_OPTIONS: ReadonlyArray<{
  value: ResumeLocale;
  label: string;
}> = [
  { value: 'zh-CN', label: '中文版本' },
  { value: 'en-US', label: 'English Version' },
];

export const TRANSLATIONS = {
  zh: {
    title: "智能简历生成器",
    reset: "重置",
    save: "保存",
    download: "下载 PDF",
    downloadWord: "下载 Word",
    import: "智能导入",
    editorTitle: "编辑",
    personal: "个人信息",
    experience: "工作经历",
    projects: "项目经历",
    education: "教育背景",
    skills: "技能特长",
    compactSkills: "精简技能",
    add: "添加",
    current: "至今",
    uploadPhoto: "上传照片",
    remove: "移除",
    importModal: {
      title: "智能导入",
      pasteText: "粘贴文本",
      uploadImage: "上传图片",
      textPlaceholder: "在这里粘贴你的简历内容（例如来自 LinkedIn）...",
      textFilePrimary: "上传 Markdown / TXT 简历",
      textFileSecondary: "支持 .md、.txt，也可以直接粘贴到上方",
      uploadPrimary: "拖拽文件或点击上传",
      uploadSecondary: "支持 PNG、JPG（最大 5MB）",
      cancel: "取消",
      analyzing: "分析中...",
      analyzeText: "分析并自动填充",
      analyzeImage: "扫描并自动填充",
      note: "* 当前为模拟导入，使用演示数据。真实应用中会接入 OCR 与大模型。"
    },
    placeholders: {
      company: "公司名称",
      role: "职位名称",
      projectName: "项目名称",
      projectRole: "项目角色",
      projectDesc: "项目描述",
      desc: "工作描述",
      school: "学校名称",
      degree: "学位/专业",
      year: "年份",
      skill: "输入技能并回车..."
    }
  }
};

export const INITIAL_DATA: ResumeData = {
  personal: {
    fullName: "Alex Morgan",
    jobTitle: "Senior Product Designer",
    email: "alex.morgan@example.com",
    phone: "+1 (555) 123-4567",
    location: "San Francisco, CA",
    summary: "Creative and detail-oriented Product Designer with over 6 years of experience in building user-centric digital products. Proficient in translating complex requirements into intuitive and visually appealing designs. Strong background in UX research, prototyping, and design systems.",
    photoUrl: null
  },
  experience: [
    {
      id: "1",
      company: "TechFlow Solutions",
      role: "Lead UI/UX Designer",
      startDate: "2021-03",
      endDate: "",
      current: true,
      description: "Leading the design team in revamping the core product suite. Implemented a new design system that improved development velocity by 40%. Collaborated with product managers to define user journeys."
    },
    {
      id: "2",
      company: "Creative Pulse Agency",
      role: "Product Designer",
      startDate: "2018-06",
      endDate: "2021-02",
      current: false,
      description: "Designed web and mobile interfaces for fintech and healthcare clients. Conducted user testing sessions and iterated on designs based on feedback."
    }
  ],
  projects: [
    {
      id: "1",
      name: "Design System Platform",
      role: "Project Lead",
      startDate: "2022-01",
      endDate: "2022-08",
      current: false,
      description: "Built a reusable component library and documentation workflow for product teams."
    }
  ],
  education: [
    {
      id: "1",
      school: "California Institute of the Arts",
      degree: "BFA in Graphic Design",
      year: "2018"
    }
  ],
  skills: ["Figma", "React", "Design Systems", "Prototyping", "User Research"],
  customSections: []
};
