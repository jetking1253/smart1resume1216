import type { ResumeData } from '../types';
import { ParseResumeInputSchema, ResumeParserError, type ParseResumeResult, type ResumeParser } from './resumeParser';
import { validateResumeData } from './resumeParser';

const resumeDataJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['personal', 'experience', 'projects', 'education', 'skills', 'customSections'],
  properties: {
    personal: {
      type: 'object',
      additionalProperties: false,
      required: ['fullName', 'jobTitle', 'email', 'phone', 'location', 'summary', 'photoUrl'],
      properties: {
        fullName: { type: 'string' },
        jobTitle: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        location: { type: 'string' },
        summary: { type: 'string' },
        photoUrl: { type: ['string', 'null'] },
      },
    },
    experience: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'company', 'role', 'startDate', 'endDate', 'current', 'description'],
        properties: {
          id: { type: 'string' },
          company: { type: 'string' },
          role: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          current: { type: 'boolean' },
          description: { type: 'string' },
        },
      },
    },
    projects: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'name', 'role', 'startDate', 'endDate', 'current', 'description'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          role: { type: 'string' },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          current: { type: 'boolean' },
          description: { type: 'string' },
        },
      },
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'school', 'degree', 'year'],
        properties: {
          id: { type: 'string' },
          school: { type: 'string' },
          degree: { type: 'string' },
          year: { type: 'string' },
        },
      },
    },
    skills: {
      type: 'array',
      items: { type: 'string' },
    },
    customSections: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'title', 'content'],
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          content: { type: 'string' },
        },
      },
    },
  },
} as const;

interface OpenAiResumeParserOptions {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}

interface OpenAiResponseContent {
  text?: unknown;
}

interface OpenAiResponseItem {
  content?: OpenAiResponseContent[];
}

interface OpenAiResponseJson {
  output_text?: unknown;
  output?: OpenAiResponseItem[];
  error?: {
    message?: string;
  };
}

const extractResponseText = (responseJson: OpenAiResponseJson) => {
  if (typeof responseJson.output_text === 'string') return responseJson.output_text;

  for (const item of responseJson.output || []) {
    for (const content of item.content || []) {
      if (typeof content.text === 'string') return content.text;
    }
  }

  return '';
};

const parseOpenAiResumeJson = (responseText: string): ResumeData => {
  try {
    return validateResumeData(JSON.parse(responseText));
  } catch {
    throw new ResumeParserError('OpenAI 返回的简历结构无效。', 502);
  }
};

export const createOpenAiResumeParser = (options: OpenAiResumeParserOptions): ResumeParser => ({
  name: 'openai',
  async parse(input: unknown): Promise<ParseResumeResult> {
    const parsedInput = ParseResumeInputSchema.parse(input);
    const inputContent: Array<{ type: 'input_text'; text: string } | { type: 'input_image'; image_url: string }> = [
      {
        type: 'input_text',
        text: [
          '请把用户提供的简历解析成 Smart Resume Builder 使用的结构化 JSON。',
          '必须忠实于原文，不要编造公司、学校、日期、技能、职责或量化成果。',
          '如果字段缺失，返回空字符串；photoUrl 返回 null。',
          '日期保留原始格式或规范成 YYYY-MM；当前在职 current=true，endDate 为空字符串。',
          '工作经历放入 experience；独立项目、项目经历、课程项目放入 projects，不要混入 experience。',
          'description 可以合并为一段文字，保留关键职责、项目和量化结果。',
          'skills 只保留专业技能关键词，应该是语言、工具、平台、框架、方法或领域关键词；不要放入沟通协作等软技能、整句职责、泛化经验描述、动作短语、成果短语或未在原文出现的技能。',
          '例如“发布质量明显提升”“支持多个工艺平台复用”“自动生成日报”“开发工程辅助工具”不是技能，不要放入 skills。',
          'customSections 当前返回空数组，除非用户原文明确有无法归类但必须保留的独立模块。',
        ].join('\n'),
      },
    ];

    if (parsedInput.text) {
      inputContent.push({ type: 'input_text', text: `简历文本：\n${parsedInput.text}` });
    }

    if (parsedInput.imageDataUrl) {
      inputContent.push({ type: 'input_image', image_url: parsedInput.imageDataUrl });
    }

    const fetchImpl = options.fetchImpl || fetch;
    const openAiResponse = await fetchImpl('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model,
        input: [
          {
            role: 'user',
            content: inputContent,
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'smart_resume_data',
            strict: true,
            schema: resumeDataJsonSchema,
          },
        },
      }),
    });

    const responseJson = (await openAiResponse.json()) as OpenAiResponseJson;
    if (!openAiResponse.ok) {
      throw new ResumeParserError(responseJson.error?.message || 'OpenAI API 调用失败。', openAiResponse.status);
    }

    return {
      resumeData: parseOpenAiResumeJson(extractResponseText(responseJson)),
      parser: 'openai',
    };
  },
});
