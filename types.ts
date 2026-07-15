export interface Experience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Project {
  id: string;
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  year: string;
}

export interface CustomSection {
  id: string;
  title: string;
  content: string;
}

export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  photoUrl: string | null;
}

export interface ResumeData {
  personal: PersonalDetails;
  experience: Experience[];
  projects: Project[];
  education: Education[];
  skills: string[];
  customSections: CustomSection[];
}

export type BuiltInResumeSectionKey = 'personal' | 'summary' | 'experience' | 'projects' | 'education' | 'skills';
export type CustomResumeSectionKey = `custom:${string}`;
export type ResumeSectionKey = BuiltInResumeSectionKey | CustomResumeSectionKey;
export type ResumeLocale = 'zh-CN' | 'en-US';

export interface ResumeLayoutSettings {
  fontFamily: string;
  baseFontSize: number;
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
  lineHeight: number;
  sectionSpacing: number;
  photoSize: number;
  photoPositionX: number;
  photoPositionY: number;
}
