export interface Experience {
  id: string;
  company: string;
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
  education: Education[];
  skills: string[];
}

export type Language = 'en' | 'zh';
