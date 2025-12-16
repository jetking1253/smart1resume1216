import { ResumeData } from './types';

// UI Dictionary for Localization
export const TRANSLATIONS = {
  en: {
    title: "Smart Resume Builder",
    reset: "Reset",
    save: "Save",
    download: "Download PDF",
    import: "Import / AI Parse",
    translate: "中文 / EN",
    editorTitle: "Editor",
    personal: "Personal Details",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    add: "Add",
    current: "Current",
    uploadPhoto: "Upload Photo",
    remove: "Remove",
    placeholders: {
      company: "Company Name",
      role: "Role / Job Title",
      desc: "Job Description",
      school: "School / University",
      degree: "Degree",
      year: "Year",
      skill: "Type skill & Enter..."
    }
  },
  zh: {
    title: "智能简历生成器",
    reset: "重置",
    save: "保存",
    download: "下载 PDF",
    import: "智能导入",
    translate: "EN / 中文",
    editorTitle: "编辑",
    personal: "个人信息",
    experience: "工作经历",
    education: "教育背景",
    skills: "技能特长",
    add: "添加",
    current: "至今",
    uploadPhoto: "上传照片",
    remove: "移除",
    placeholders: {
      company: "公司名称",
      role: "职位名称",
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
  education: [
    {
      id: "1",
      school: "California Institute of the Arts",
      degree: "BFA in Graphic Design",
      year: "2018"
    }
  ],
  skills: ["Figma", "React Basics", "Design Systems", "Prototyping", "Adobe Creative Suite", "User Research"]
};

// Mock Chinese Data for Translation Feature
export const MOCK_CN_DATA: ResumeData = {
  personal: {
    fullName: "李明",
    jobTitle: "高级产品设计师",
    email: "liming@example.com",
    phone: "138-0000-0000",
    location: "中国, 上海",
    summary: "富有创意且注重细节的产品设计师，拥有超过6年的用户中心数字产品构建经验。擅长将复杂的需求转化为直观且视觉吸引力强的设计。在用户体验研究、原型设计和设计系统方面拥有深厚的背景。",
    photoUrl: null
  },
  experience: [
    {
      id: "1",
      company: "科技流解决方案",
      role: "首席 UI/UX 设计师",
      startDate: "2021-03",
      endDate: "",
      current: true,
      description: "领导设计团队改进核心产品套件。实施了新的设计系统，将开发速度提高了40%。与产品经理合作定义用户旅程。"
    },
    {
      id: "2",
      company: "创意脉搏代理",
      role: "产品设计师",
      startDate: "2018-06",
      endDate: "2021-02",
      current: false,
      description: "为金融科技和医疗保健客户设计Web和移动界面。进行用户测试会议并根据反馈迭代设计。"
    }
  ],
  education: [
    {
      id: "1",
      school: "加利福尼亚艺术学院",
      degree: "平面设计学士",
      year: "2018"
    }
  ],
  skills: ["Figma", "React 基础", "设计系统", "原型设计", "Adobe 创意套件", "用户研究"]
};

// Mock Data for "Smart Import" feature
export const MOCK_IMPORTED_DATA: ResumeData = {
  personal: {
    fullName: "Sarah Connor",
    jobTitle: "Cybersecurity Analyst",
    email: "sarah.c@skynet-resistance.org",
    phone: "+1 (909) 555-0199",
    location: "Los Angeles, CA",
    summary: "Highly motivated security analyst with a proven track record of identifying vulnerabilities and securing critical infrastructure. Experienced in threat intelligence and automated defense systems.",
    photoUrl: null
  },
  experience: [
    {
      id: "101",
      company: "CyberDyne Systems",
      role: "Security Consultant",
      startDate: "2020-01",
      endDate: "2023-05",
      current: false,
      description: "Audited internal security protocols. Discovered critical zero-day vulnerabilities in neural network processors."
    }
  ],
  education: [
    {
      id: "201",
      school: "MIT",
      degree: "M.S. in Computer Science",
      year: "2019"
    }
  ],
  skills: ["Penetration Testing", "Python", "Network Security", "Cryptography", "Risk Assessment"]
};
