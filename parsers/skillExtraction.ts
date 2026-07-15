const DEFAULT_MAX_SKILLS = 18;

type KnownSkill = {
  label: string;
  pattern: RegExp;
};

const knownSkills: KnownSkill[] = [
  { label: 'React', pattern: /\bReact\b/i },
  { label: 'TypeScript', pattern: /\bTypeScript\b/i },
  { label: 'JavaScript', pattern: /\bJavaScript\b/i },
  { label: 'HTML', pattern: /\bHTML\b/i },
  { label: 'CSS', pattern: /\bCSS\b/i },
  { label: 'Vite', pattern: /\bVite\b/i },
  { label: 'Node.js', pattern: /\bNode(?:\.js|JS)?\b/i },
  { label: 'Zod', pattern: /\bZod\b/i },
  { label: 'Vitest', pattern: /\bVitest\b/i },
  { label: 'Jest', pattern: /\bJest\b/i },
  { label: 'Playwright', pattern: /\bPlaywright\b/i },
  { label: 'Python', pattern: /\bPython\b/i },
  { label: 'Java', pattern: /(^|[^A-Za-z])Java($|[^A-Za-z])/ },
  { label: 'Spring Boot', pattern: /\bSpring\s+Boot\b/i },
  { label: 'MySQL', pattern: /\bMySQL\b/i },
  { label: 'PostgreSQL', pattern: /\bPostgreSQL\b/i },
  { label: 'Redis', pattern: /\bRedis\b/i },
  { label: 'Docker', pattern: /\bDocker\b/i },
  { label: 'Kubernetes', pattern: /\bKubernetes\b/i },
  { label: 'Git', pattern: /\bGit\b/i },
  { label: 'CI/CD', pattern: /\bCI\s*\/\s*CD\b/i },
  { label: 'REST API', pattern: /\bREST\s+API\b/i },
  { label: 'GraphQL', pattern: /\bGraphQL\b/i },
  { label: 'Figma', pattern: /\bFigma\b/i },
  { label: 'PDK', pattern: /\bPDK\b/ },
  { label: 'PCell', pattern: /\bPCell\b/i },
  { label: 'EDA', pattern: /\bEDA\b/ },
  { label: 'CAD', pattern: /\bCAD\b/ },
  { label: 'SKILL', pattern: /\bSKILL\b/ },
  { label: 'TCL', pattern: /\bTCL\b/ },
  { label: 'Linux', pattern: /\bLinux\b/i },
  { label: 'Virtuoso', pattern: /\bVirtuoso\b/i },
  { label: 'Calibre', pattern: /\bCalibre\b/i },
  { label: 'DRC', pattern: /\bDRC\b/ },
  { label: 'LVS', pattern: /\bLVS\b/ },
  { label: 'SPICE', pattern: /\bSPICE\b/ },
  { label: 'Verilog', pattern: /\bVerilog\b/i },
  { label: 'Shell', pattern: /\b(?:Shell|Bash)\b/i },
  { label: 'Jenkins', pattern: /\bJenkins\b/i },
  { label: '前端工程化', pattern: /前端工程化/ },
  { label: '组件工程化', pattern: /组件工程化/ },
  { label: '组件库', pattern: /组件库/ },
  { label: '性能优化', pattern: /性能优化/ },
  { label: '设计系统', pattern: /设计系统/ },
  { label: '数据看板', pattern: /数据看板/ },
  { label: '自动化测试', pattern: /自动化测试/ },
  { label: '版图验证', pattern: /版图验证/ },
];

const softSkillPattern =
  /沟通|协作|团队|跨团队|学习能力|责任心|抗压|执行力|主动性|问题分析|分析能力|良好|扎实|认真|细致/;

const noisyPhrasePattern =
  /负责|参与|主导|推动|建设|上线|落地|覆盖|减少|降低|提高|提升|优化到|发布|复用|生成|支持|协助|开发.*工具|工具.*开发|客户|需求|业务|模块|页面|团队|经验|日报|质量/;

const genericSkillPattern = /^(技能|技术|工具|能力|经验|熟练|熟悉|掌握|了解|其他|基础|流程)$/i;
const allowedChineseSkillLabels = new Set(
  knownSkills.filter((skill) => /[\u4e00-\u9fff]/.test(skill.label)).map((skill) => skill.label),
);

const splitSkillCandidates = (line: string) =>
  line
    .replace(/^[-*]\s+/, '')
    .replace(/^[^:：]{1,12}[:：]\s*/, '')
    .split(/[,，;；、|]+|(?:以及|及|和|与)|\s{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

const skillKey = (skill: string) => skill.toLowerCase().replace(/[\s._/-]+/g, '');

const normalizeCandidate = (candidate: string) =>
  candidate
    .replace(/^[-*]\s+/, '')
    .replace(/^\d+[.)、]\s*/, '')
    .replace(/^(熟悉|掌握|具备|了解|精通|使用|负责|参与)\s*/, '')
    .replace(/^(熟悉|掌握|具备|了解|精通|使用|负责|参与)(?=[A-Za-z\u4e00-\u9fff])/, '')
    .replace(/[。！？.!?]+$/, '')
    .trim();

const extractKnownSkillsFromText = (text: string) =>
  knownSkills
    .map((skill, order) => {
      const match = skill.pattern.exec(text);
      return match ? { label: skill.label, index: match.index, order } : null;
    })
    .filter((skill): skill is { label: string; index: number; order: number } => skill !== null)
    .sort((left, right) => left.index - right.index || left.order - right.order)
    .map((skill) => skill.label);

const looksLikeProfessionalSkill = (skill: string) => {
  if (skill.length < 2 || skill.length > 32) return false;
  if (genericSkillPattern.test(skill)) return false;
  if (softSkillPattern.test(skill)) return false;
  if (noisyPhrasePattern.test(skill)) return false;
  if (/[。！？!?]/.test(skill)) return false;

  const isKnown = knownSkills.some((knownSkill) => knownSkill.label === skill);
  if (isKnown) return true;

  const hasChinese = /[\u4e00-\u9fff]/.test(skill);
  if (hasChinese) {
    return allowedChineseSkillLabels.has(skill);
  }

  return /^[A-Za-z0-9][A-Za-z0-9 .+#-]{0,31}$/.test(skill);
};

export const compactSkillList = (rawSkills: string[], options: { sourceText?: string; maxSkills?: number } = {}) => {
  const maxSkills = options.maxSkills ?? DEFAULT_MAX_SKILLS;
  const result: string[] = [];
  const seen = new Set<string>();

  const addSkill = (skill: string) => {
    const normalized = normalizeCandidate(skill);
    if (!looksLikeProfessionalSkill(normalized)) return;

    const key = skillKey(normalized);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(normalized);
  };

  for (const rawSkill of rawSkills) {
    const candidates = splitSkillCandidates(rawSkill);
    for (const candidate of candidates) {
      const knownMatches = extractKnownSkillsFromText(candidate);
      if (
        knownMatches.length > 0 &&
        (knownMatches.length > 1 || /[\u4e00-\u9fff]/.test(candidate) || candidate.includes('/') || candidate.length > 18)
      ) {
        knownMatches.forEach(addSkill);
      } else {
        addSkill(candidate);
      }
    }
  }

  if (options.sourceText) {
    extractKnownSkillsFromText(options.sourceText).forEach(addSkill);
  }

  return result.slice(0, maxSkills);
};

export const extractProfessionalSkills = (sourceText: string, skillLines: string[]) =>
  compactSkillList(skillLines, { sourceText });
