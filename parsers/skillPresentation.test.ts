import { describe, expect, it } from 'vitest';
import { buildSkillGroups, formatSkillGroupsAsLines } from './skillPresentation';

describe('skillPresentation', () => {
  it('formats semiconductor resume skills into professional categorized technology stack groups', () => {
    const groups = buildSkillGroups([
      '3',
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
      'Calibre',
    ]);

    expect(groups).toEqual([
      { name: '编程/脚本', skills: ['Python', 'Shell', 'SKILL'] },
      { name: 'EDA/CAD', skills: ['PCell', 'DRC', 'PDK', 'EDA', 'LVS', 'Calibre'] },
      { name: '工程化/测试', skills: ['Git', 'Jenkins'] },
      { name: '工具/平台', skills: ['Linux'] },
    ]);
  });

  it('formats front-end resume skills into concise resume lines', () => {
    expect(
      formatSkillGroupsAsLines([
        'React',
        'TypeScript',
        'JavaScript',
        'HTML',
        'CSS',
        'Vite',
        'Node.js',
        'Zod',
        'Vitest',
        '前端工程化',
        '性能优化',
        '设计系统',
      ]),
    ).toEqual([
      '编程/脚本: TypeScript、JavaScript',
      '前端技术: React、HTML、CSS、Vite、前端工程化、设计系统',
      '后端/数据: Node.js',
      '工程化/测试: Vitest、性能优化',
      '工具/平台: Zod',
    ]);
  });
});
