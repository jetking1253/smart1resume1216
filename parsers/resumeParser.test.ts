import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createMockResumeParser, parseResumeTextDeterministically } from './mockResumeParser';
import { createOpenAiResumeParser } from './openAiResumeParser';
import { createResumeParser, ResumeParserError } from './resumeParser';
import { compactSkillList } from './skillExtraction';

const sampleResumeText = [
  'Jane Doe',
  'Frontend Engineer',
  'jane@example.com',
  '+1 555 123 4567',
  'Location: New York, NY',
  '',
  'Summary',
  'Builds accessible product interfaces.',
  '',
  'Experience',
  'Acme Inc',
  'Senior Frontend Engineer | 2021-01 - Present',
  'Led design system adoption across three product teams.',
  '',
  'Education',
  'State University',
  'BS Computer Science | 2019',
  '',
  'Skills',
  'React, TypeScript, Accessibility',
].join('\n');

const pdkResumeText = [
  '# 张明（示例简历）',
  '',
  '应聘岗位： PDK Engineer / CAD Engineer',
  '邮箱：zhangming.demo@example.com',
  '电话：138-0000-0000',
  '地点：上海',
  '',
  '## 个人总结',
  '拥有3年集成电路设计支持与EDA开发经验，熟悉PDK开发、PCell设计、版图验证流程及EDA自动化脚本开发。',
  '',
  '## 工作经历',
  '### 华东半导体科技有限公司',
  'PDK 开发工程师 | 2022-07 - 至今',
  '- 负责 PDK rule deck 维护、PCell 参数化设计和版图验证自动化脚本开发。',
  '- 与工艺、版图和设计团队协作定位 DRC/LVS 问题。',
  '',
  '### 芯原微电子有限公司',
  'CAD 实习工程师 | 2021-06 - 2022-06',
  '- 支持 EDA 工具链环境配置和脚本维护。',
  '',
  '## 教育经历',
  '上海交通大学',
  '微电子科学与工程本科 | 2021',
  '',
  '## 课程与证书',
  '- 模拟集成电路设计',
  '- Linux Shell 自动化',
  '',
  '## 专业技能',
  'Python, SKILL, TCL, Linux, Virtuoso, Calibre, DRC, LVS',
].join('\n');

describe('resume parser abstraction', () => {
  it('parses pasted text deterministically with the mock parser', () => {
    const parsed = parseResumeTextDeterministically(sampleResumeText);

    expect(parsed.personal.fullName).toBe('Jane Doe');
    expect(parsed.personal.jobTitle).toBe('Frontend Engineer');
    expect(parsed.personal.email).toBe('jane@example.com');
    expect(parsed.personal.phone).toBe('+1 555 123 4567');
    expect(parsed.personal.location).toBe('New York, NY');
    expect(parsed.experience[0]).toMatchObject({
      company: 'Acme Inc',
      role: 'Senior Frontend Engineer',
      current: true,
    });
    expect(parsed.education[0]).toMatchObject({
      school: 'State University',
      degree: 'BS Computer Science',
      year: '2019',
    });
    expect(parsed.skills).toEqual(['React', 'TypeScript', 'Accessibility']);
  });

  it('parses the local markdown demo resume used for manual testing', () => {
    const demoResumeText = readFileSync(new URL('../demo_resume.md', import.meta.url), 'utf8');
    const parsed = parseResumeTextDeterministically(demoResumeText);

    expect(parsed.personal.fullName).toBe('张明（示例简历）');
    expect(parsed.personal.jobTitle).toBe('PDK Engineer / CAD Engineer');
    expect(parsed.personal.email).toBe('zhangming.demo@example.com');
    expect(parsed.personal.phone).toBe('138-0000-0000');
    expect(parsed.personal.location).toBe('上海');
    expect(parsed.personal.summary).toContain('拥有3年集成电路设计支持与EDA开发经验');
    expect(parsed.personal.summary).not.toContain('---');
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.projects).toHaveLength(3);
    expect(parsed.experience[0]).toMatchObject({
      company: '示例半导体科技有限公司',
      role: 'PDK Engineer',
      startDate: '2023-07',
      current: true,
    });
    expect(parsed.experience[0].description).toContain('PDK自动回归验证平台');
    expect(parsed.experience[0].description).not.toContain('---');
    expect(parsed.projects[0]).toMatchObject({
      name: 'PDK自动化验证平台',
      role: '',
    });
    expect(parsed.projects[1].name).toBe('PCell开发项目');
    expect(parsed.projects[2].name).toBe('EDA自动化工具开发');
    expect(parsed.education[0]).toMatchObject({
      school: '示例大学',
      degree: '电子科学与技术（硕士）',
      year: '2020.09 – 2023.06',
    });
    expect(parsed.skills).toContain('Python');
    expect(parsed.skills).toContain('Cadence Virtuoso');
  });

  it('keeps work experience and education separated in Chinese markdown resumes', () => {
    const parsed = parseResumeTextDeterministically(pdkResumeText);

    expect(parsed.personal.fullName).toBe('张明（示例简历）');
    expect(parsed.personal.jobTitle).toBe('PDK Engineer / CAD Engineer');
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.experience[0]).toMatchObject({
      company: '华东半导体科技有限公司',
      role: 'PDK 开发工程师',
      startDate: '2022-07',
      current: true,
    });
    expect(parsed.experience[1]).toMatchObject({
      company: '芯原微电子有限公司',
      role: 'CAD 实习工程师',
      startDate: '2021-06',
      endDate: '2022-06',
    });
    expect(parsed.education).toHaveLength(1);
    expect(parsed.education[0]).toMatchObject({
      school: '上海交通大学',
      degree: '微电子科学与工程本科',
      year: '2021',
    });
    expect(parsed.skills).toEqual([
      'Python',
      'SKILL',
      'TCL',
      'Linux',
      'Virtuoso',
      'Calibre',
      'DRC',
      'LVS',
      'PDK',
      'CAD',
      'EDA',
      'PCell',
      '版图验证',
      'Shell',
    ]);
  });

  it('extracts concise professional skills from resume evidence without turning sentences into skills', () => {
    const text = [
      '张明',
      'PDK Engineer / CAD Engineer',
      '',
      '个人总结',
      '熟悉PDK开发、PCell设计、版图验证流程及EDA自动化脚本开发，具备良好的跨团队沟通能力。',
      '',
      '工作经历',
      '华东半导体科技有限公司',
      'PDK 开发工程师 | 2022-07 - 至今',
      '- 负责 DRC/LVS rule deck 维护，使用 Python、SKILL、TCL 和 Calibre 提升验证效率。',
    ].join('\n');

    const parsed = parseResumeTextDeterministically(text);

    expect(parsed.skills).toEqual(['PDK', 'CAD', 'PCell', '版图验证', 'EDA', 'DRC', 'LVS', 'Python', 'SKILL', 'TCL', 'Calibre']);
    expect(parsed.skills).not.toContain('跨团队沟通能力');
    expect(parsed.skills.some((skill) => skill.includes('负责'))).toBe(false);
  });

  it('compacts noisy skill phrases into deduplicated professional keywords', () => {
    expect(
      compactSkillList([
        '熟悉PDK开发、PCell设计、版图验证流程及EDA自动化脚本开发',
        '具备良好的沟通协作能力',
        'Python',
        'python',
        '负责 DRC/LVS rule deck 维护',
      ]),
    ).toEqual(['PDK', 'PCell', '版图验证', 'EDA', 'Python', 'DRC', 'LVS']);
  });

  it('rejects responsibility and result phrases that are not resume skills', () => {
    expect(
      compactSkillList([
        'Python',
        'Linux',
        'Git',
        'Jenkins',
        'Shell',
        '人工参',
        '发布质量明显提升',
        'PCell',
        'SKILL',
        '参数化版图设计',
        'DRC',
        'PDK',
        '支持多个工艺平台复用',
        'EDA',
        '开发工程辅助工具',
        'LVS',
        '自动生成日报',
      ]),
    ).toEqual(['Python', 'Linux', 'Git', 'Jenkins', 'Shell', 'PCell', 'SKILL', 'DRC', 'PDK', 'EDA', 'LVS']);
  });

  it('parses multiple work experiences when company, role, and dates are on separate lines', () => {
    const text = [
      '王强',
      '后端工程师',
      'wangqiang@example.com',
      '',
      '工作经历',
      '甲方科技有限公司',
      '高级后端工程师',
      '2023.01-至今',
      '- 负责订单系统重构。',
      '- 优化接口性能。',
      '乙方软件有限公司',
      'Java 工程师',
      '2020.06-2022.12',
      '- 参与支付系统开发。',
      '',
      '教育背景',
      '浙江大学',
      '计算机科学与技术本科 | 2020',
      '',
      '技能',
      'Java, Spring Boot, MySQL',
    ].join('\n');

    const parsed = parseResumeTextDeterministically(text);

    expect(parsed.experience).toHaveLength(2);
    expect(parsed.experience[0]).toMatchObject({
      company: '甲方科技有限公司',
      role: '高级后端工程师',
      startDate: '2023-01',
      current: true,
    });
    expect(parsed.experience[0].description).toContain('订单系统重构');
    expect(parsed.experience[1]).toMatchObject({
      company: '乙方软件有限公司',
      role: 'Java 工程师',
      startDate: '2020-06',
      endDate: '2022-12',
    });
    expect(parsed.education).toHaveLength(1);
    expect(parsed.skills).toEqual(['Java', 'Spring Boot', 'MySQL']);
  });

  it('returns empty fields for mock image parsing without fabricating resume facts', async () => {
    const parser = createMockResumeParser();
    const result = await parser.parse({ imageDataUrl: 'data:image/png;base64,abc' });

    expect(result.parser).toBe('mock');
    expect(result.resumeData.personal.fullName).toBe('');
    expect(result.resumeData.experience).toEqual([]);
    expect(result.resumeData.skills).toEqual([]);
  });

  it('uses mock mode when explicitly selected', () => {
    expect(createResumeParser({ mode: 'mock' }).name).toBe('mock');
  });

  it('uses OpenAI mode when explicitly selected with an API key', () => {
    expect(createResumeParser({ mode: 'openai', openAiApiKey: 'sk-test' }).name).toBe('openai');
  });

  it('throws a parser error for OpenAI mode without an API key', () => {
    expect(() => createResumeParser({ mode: 'openai' })).toThrow(ResumeParserError);
  });

  it('defaults auto mode to mock when no OpenAI key exists', () => {
    expect(createResumeParser({ mode: 'auto' }).name).toBe('mock');
  });

  it('validates OpenAI parser output before returning resume data', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        output_text: JSON.stringify({
          personal: {
            fullName: 'Jane Doe',
            jobTitle: 'Frontend Engineer',
            email: 'jane@example.com',
            phone: '+1 555 123 4567',
            location: 'New York, NY',
            summary: 'Builds accessible product interfaces.',
            photoUrl: null,
          },
          experience: [],
          projects: [],
          education: [],
          skills: ['React'],
        }),
      }),
    })) as unknown as typeof fetch;

    const parser = createOpenAiResumeParser({
      apiKey: 'sk-test',
      model: 'test-model',
      fetchImpl,
    });
    const result = await parser.parse({ text: sampleResumeText });

    expect(result.parser).toBe('openai');
    expect(result.resumeData.personal.fullName).toBe('Jane Doe');
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('rejects invalid OpenAI parser output', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ output_text: JSON.stringify({ personal: {} }) }),
    })) as unknown as typeof fetch;

    const parser = createOpenAiResumeParser({
      apiKey: 'sk-test',
      model: 'test-model',
      fetchImpl,
    });

    await expect(parser.parse({ text: sampleResumeText })).rejects.toThrow(ResumeParserError);
  });
});
