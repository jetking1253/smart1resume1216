import React, { useRef } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { ResumeData, Experience, Project, Education, CustomSection } from '../types';
import { TRANSLATIONS } from '../constants';
import { compactSkillList } from '../parsers/skillExtraction';

interface EditorProps {
  data: ResumeData;
  setData: React.Dispatch<React.SetStateAction<ResumeData>>;
  className?: string;
  scrollMode?: 'self' | 'parent';
}

export const Editor: React.FC<EditorProps> = ({ data, setData, className = '', scrollMode = 'self' }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = TRANSLATIONS.zh;

  // --- Handlers ---

  const handlePersonalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setData((prev) => ({
      ...prev,
      personal: { ...prev.personal, [name]: value },
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setData((prev) => ({
          ...prev,
          personal: { ...prev.personal, photoUrl: reader.result as string },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setData((prev) => ({
      ...prev,
      personal: { ...prev.personal, photoUrl: null },
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Experience Handlers
  const addExperience = () => {
    const newExp: Experience = {
      id: Date.now().toString(),
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    setData((prev) => ({ ...prev, experience: [newExp, ...prev.experience] }));
  };

  const updateExperience = <K extends keyof Experience>(id: string, field: K, value: Experience[K]) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }));
  };

  const removeExperience = (id: string) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.filter((exp) => exp.id !== id),
    }));
  };

  // Project Handlers
  const addProject = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: '',
      role: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    setData((prev) => ({ ...prev, projects: [newProject, ...prev.projects] }));
  };

  const updateProject = <K extends keyof Project>(id: string, field: K, value: Project[K]) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((project) =>
        project.id === id ? { ...project, [field]: value } : project
      ),
    }));
  };

  const removeProject = (id: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((project) => project.id !== id),
    }));
  };

  // Education Handlers
  const addEducation = () => {
    const newEdu: Education = {
      id: Date.now().toString(),
      school: '',
      degree: '',
      year: '',
    };
    setData((prev) => ({ ...prev, education: [newEdu, ...prev.education] }));
  };

  const updateEducation = (id: string, field: keyof Education, value: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((edu) =>
        edu.id === id ? { ...edu, [field]: value } : edu
      ),
    }));
  };

  const removeEducation = (id: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.filter((edu) => edu.id !== id),
    }));
  };

  // Skills Handlers
  const handleSkillAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const val = e.currentTarget.value.trim();
      if (val && !data.skills.includes(val)) {
        setData((prev) => ({ ...prev, skills: [...prev.skills, val] }));
        e.currentTarget.value = '';
      }
    }
  };

  const removeSkill = (skill: string) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const compactSkills = () => {
    setData((prev) => {
      return { ...prev, skills: compactSkillList(prev.skills) };
    });
  };

  // Custom Section Handlers
  const addCustomSection = () => {
    const newSection: CustomSection = {
      id: `custom-${Date.now()}`,
      title: '自定义模块',
      content: '',
    };
    setData((prev) => ({ ...prev, customSections: [...prev.customSections, newSection] }));
  };

  const updateCustomSection = <K extends keyof CustomSection>(id: string, field: K, value: CustomSection[K]) => {
    setData((prev) => ({
      ...prev,
      customSections: prev.customSections.map((section) =>
        section.id === id ? { ...section, [field]: value } : section
      ),
    }));
  };

  const removeCustomSection = (id: string) => {
    setData((prev) => ({
      ...prev,
      customSections: prev.customSections.filter((section) => section.id !== id),
    }));
  };

  const containerClassName =
    scrollMode === 'self'
      ? `h-full overflow-y-auto p-6 bg-white border-r border-gray-200 custom-scrollbar ${className}`
      : `min-h-full p-6 bg-white ${className}`;

  return (
    <div className={containerClassName}>
      <h2 className="text-lg font-bold text-gray-800 mb-6 uppercase tracking-wider border-b pb-2">{t.editorTitle}</h2>

      {/* Personal Details */}
      <section className="mb-8">
        <h3 className="text-md font-semibold text-gray-700 mb-4">{t.personal}</h3>
        
        {/* Photo Upload */}
        <div className="mb-6 flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-300">
            {data.personal.photoUrl ? (
              <img src={data.personal.photoUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <Upload className="w-6 h-6 text-gray-400" />
            )}
          </div>
          <div>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="text-sm px-3 py-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition font-medium"
            >
              {t.uploadPhoto}
            </button>
            {data.personal.photoUrl && (
              <button onClick={removePhoto} className="ml-2 text-sm text-red-500 hover:text-red-700">{t.remove}</button>
            )}
            <input 
              ref={fileInputRef}
              type="file" 
              className="hidden" 
              accept="image/*"
              onChange={handlePhotoUpload}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Full Name</label>
            <input
              type="text"
              name="fullName"
              value={data.personal.fullName}
              onChange={handlePersonalChange}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              placeholder="e.g. John Doe"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Job Title</label>
            <input
              type="text"
              name="jobTitle"
              value={data.personal.jobTitle}
              onChange={handlePersonalChange}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="e.g. Software Engineer"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Email</label>
              <input
                type="email"
                name="email"
                value={data.personal.email}
                onChange={handlePersonalChange}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Phone</label>
              <input
                type="text"
                name="phone"
                value={data.personal.phone}
                onChange={handlePersonalChange}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Location</label>
            <input
              type="text"
              name="location"
              value={data.personal.location}
              onChange={handlePersonalChange}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Professional Summary</label>
            <textarea
              name="summary"
              rows={4}
              value={data.personal.summary}
              onChange={handlePersonalChange}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none resize-y"
              placeholder="Write a brief summary of your career..."
            />
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-md font-semibold text-gray-700">{t.experience}</h3>
          <button 
            onClick={addExperience}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus size={16} /> {t.add}
          </button>
        </div>
        
        <div className="space-y-4">
          {data.experience.map((exp) => (
            <div key={exp.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50 relative group">
              <button 
                onClick={() => removeExperience(exp.id)}
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
              
              <div className="grid grid-cols-1 gap-3">
                <input
                  type="text"
                  placeholder={t.placeholders.company}
                  value={exp.company}
                  onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm font-medium"
                />
                <input
                  type="text"
                  placeholder={t.placeholders.role}
                  value={exp.role}
                  onChange={(e) => updateExperience(exp.id, 'role', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                   <input
                    type="month"
                    value={exp.startDate}
                    onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                    className="w-full p-2 bg-white border border-gray-300 rounded text-sm text-gray-600"
                  />
                  <div className="flex items-center gap-2">
                    {!exp.current && (
                         <input
                         type="month"
                         value={exp.endDate}
                         onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                         className="w-full p-2 bg-white border border-gray-300 rounded text-sm text-gray-600"
                       />
                    )}
                     <label className="flex items-center gap-1 text-xs whitespace-nowrap cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={exp.current}
                        onChange={(e) => updateExperience(exp.id, 'current', e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      {t.current}
                    </label>
                  </div>
                </div>
                <textarea
                  placeholder={t.placeholders.desc}
                  rows={3}
                  value={exp.description}
                  onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-md font-semibold text-gray-700">{t.projects}</h3>
          <button
            onClick={addProject}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus size={16} /> {t.add}
          </button>
        </div>

        <div className="space-y-4">
          {data.projects.map((project) => (
            <div key={project.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50 relative group">
              <button
                onClick={() => removeProject(project.id)}
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={16} />
              </button>

              <div className="grid grid-cols-1 gap-3">
                <input
                  type="text"
                  placeholder={t.placeholders.projectName}
                  value={project.name}
                  onChange={(e) => updateProject(project.id, 'name', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm font-medium"
                />
                <input
                  type="text"
                  placeholder={t.placeholders.projectRole}
                  value={project.role}
                  onChange={(e) => updateProject(project.id, 'role', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="month"
                    value={project.startDate}
                    onChange={(e) => updateProject(project.id, 'startDate', e.target.value)}
                    className="w-full p-2 bg-white border border-gray-300 rounded text-sm text-gray-600"
                  />
                  <div className="flex items-center gap-2">
                    {!project.current && (
                      <input
                        type="month"
                        value={project.endDate}
                        onChange={(e) => updateProject(project.id, 'endDate', e.target.value)}
                        className="w-full p-2 bg-white border border-gray-300 rounded text-sm text-gray-600"
                      />
                    )}
                    <label className="flex items-center gap-1 text-xs whitespace-nowrap cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={project.current}
                        onChange={(e) => updateProject(project.id, 'current', e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      {t.current}
                    </label>
                  </div>
                </div>
                <textarea
                  placeholder={t.placeholders.projectDesc}
                  rows={3}
                  value={project.description}
                  onChange={(e) => updateProject(project.id, 'description', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-md font-semibold text-gray-700">{t.education}</h3>
          <button 
            onClick={addEducation}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus size={16} /> {t.add}
          </button>
        </div>
        
        <div className="space-y-3">
          {data.education.map((edu) => (
            <div key={edu.id} className="p-3 border border-gray-200 rounded-lg bg-gray-50 relative group">
               <button 
                onClick={() => removeEducation(edu.id)}
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
              <div className="grid grid-cols-1 gap-2">
                <input
                  type="text"
                  placeholder={t.placeholders.school}
                  value={edu.school}
                  onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm font-medium"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder={t.placeholders.degree}
                    value={edu.degree}
                    onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                    className="col-span-2 w-full p-2 bg-white border border-gray-300 rounded text-sm"
                  />
                  <input
                    type="text"
                    placeholder={t.placeholders.year}
                    value={edu.year}
                    onChange={(e) => updateEducation(edu.id, 'year', e.target.value)}
                    className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Skills */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-md font-semibold text-gray-700">{t.skills}</h3>
          <button
            onClick={compactSkills}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            {t.compactSkills}
          </button>
        </div>
        <input
          type="text"
          placeholder={t.placeholders.skill}
          onKeyDown={handleSkillAdd}
          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none mb-3"
        />
        <div className="flex flex-wrap gap-2">
          {data.skills.map((skill, index) => (
            <span key={index} className="bg-gray-200 text-gray-800 text-sm px-3 py-1 rounded-full flex items-center gap-1">
              {skill}
              <button 
                onClick={() => removeSkill(skill)}
                className="hover:text-red-500"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* Custom Sections */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-md font-semibold text-gray-700">自定义模块</h3>
          <button
            onClick={addCustomSection}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus size={16} /> {t.add}
          </button>
        </div>

        <div className="space-y-4">
          {data.customSections.map((section) => (
            <div key={section.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50 relative group">
              <button
                onClick={() => removeCustomSection(section.id)}
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
              <div className="grid grid-cols-1 gap-3">
                <input
                  type="text"
                  placeholder="模块标题"
                  value={section.title}
                  onChange={(event) => updateCustomSection(section.id, 'title', event.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm font-medium"
                />
                <textarea
                  placeholder="模块内容"
                  rows={4}
                  value={section.content}
                  onChange={(event) => updateCustomSection(section.id, 'content', event.target.value)}
                  className="w-full p-2 bg-white border border-gray-300 rounded text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
