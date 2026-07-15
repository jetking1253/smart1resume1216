import { compactSkillList } from './skillExtraction';

export interface SkillGroup {
  name: string;
  skills: string[];
}

const groupDefinitions: Array<{ name: string; patterns: RegExp[] }> = [
  {
    name: '编程/脚本',
    patterns: [
      /^Python$/i,
      /^JavaScript$/i,
      /^TypeScript$/i,
      /^Java$/i,
      /^TCL$/i,
      /^Shell$/i,
      /^Bash$/i,
      /^SKILL$/i,
      /^Verilog$/i,
    ],
  },
  {
    name: '前端技术',
    patterns: [
      /^React$/i,
      /^Vue$/i,
      /^Angular$/i,
      /^HTML$/i,
      /^CSS$/i,
      /^Vite$/i,
      /^Next\.?js$/i,
      /^设计系统$/,
      /^组件库$/,
      /^前端工程化$/,
      /^组件工程化$/,
      /^数据看板$/,
    ],
  },
  {
    name: '后端/数据',
    patterns: [/^Node\.?js$/i, /^Spring Boot$/i, /^MySQL$/i, /^PostgreSQL$/i, /^Redis$/i, /^REST API$/i, /^GraphQL$/i],
  },
  {
    name: 'EDA/CAD',
    patterns: [
      /^PDK$/i,
      /^PCell$/i,
      /^EDA$/i,
      /^CAD$/i,
      /^Virtuoso$/i,
      /^Calibre$/i,
      /^DRC$/i,
      /^LVS$/i,
      /^SPICE$/i,
      /^版图验证$/,
    ],
  },
  {
    name: '工程化/测试',
    patterns: [/^Git$/i, /^Jenkins$/i, /^CI\/CD$/i, /^Docker$/i, /^Kubernetes$/i, /^Vitest$/i, /^Jest$/i, /^Playwright$/i, /^自动化测试$/, /^性能优化$/],
  },
  {
    name: '工具/平台',
    patterns: [/^Linux$/i, /^Figma$/i, /^Zod$/i],
  },
];

const matchesGroup = (skill: string, patterns: RegExp[]) => patterns.some((pattern) => pattern.test(skill));

export const buildSkillGroups = (skills: string[], options: { maxSkills?: number } = {}): SkillGroup[] => {
  const cleanedSkills = compactSkillList(skills, { maxSkills: options.maxSkills ?? 24 });
  const used = new Set<string>();
  const groups: SkillGroup[] = [];

  for (const definition of groupDefinitions) {
    const groupSkills = cleanedSkills.filter((skill) => {
      if (used.has(skill)) return false;
      return matchesGroup(skill, definition.patterns);
    });

    if (groupSkills.length > 0) {
      groupSkills.forEach((skill) => used.add(skill));
      groups.push({ name: definition.name, skills: groupSkills });
    }
  }

  const otherSkills = cleanedSkills.filter((skill) => !used.has(skill));
  if (otherSkills.length > 0) groups.push({ name: '其他专业技能', skills: otherSkills });

  return groups;
};

export const formatSkillGroupsAsLines = (skills: string[]) =>
  buildSkillGroups(skills).map((group) => `${group.name}: ${group.skills.join('、')}`);
