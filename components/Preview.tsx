import React, { useEffect, useState, useRef } from 'react';
import { Mail, Phone, MapPin, Briefcase, GraduationCap, Code } from 'lucide-react';
import { ResumeData, Experience, Education } from '../types';

interface PreviewProps {
  data: ResumeData;
  setData: React.Dispatch<React.SetStateAction<ResumeData>>;
}

export const Preview: React.FC<PreviewProps> = ({ data, setData }) => {
  const { personal, experience, education, skills } = data;
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageBreaks, setPageBreaks] = useState<number[]>([]);

  // --- Page Break Calculation ---
  // A4 height at 96 DPI is approximately 1123px (297mm).
  // We calculate where the lines should appear visually to guide the user.
  useEffect(() => {
    if (containerRef.current) {
      // 297mm in pixels (approximate for screen display)
      // 1mm = 3.78px
      const a4HeightPx = 1122.5; 
      const totalHeight = containerRef.current.scrollHeight;
      const pages = Math.ceil(totalHeight / a4HeightPx);
      
      const breaks = [];
      for (let i = 1; i < pages + 1; i++) { // Generate a few extra lines for safety
        breaks.push(i * a4HeightPx);
      }
      setPageBreaks(breaks);
    }
  }, [data]); // Recalculate when data changes

  // --- Inline Update Helpers ---
  const updatePersonal = (field: keyof typeof personal, value: string) => {
    setData(prev => ({
      ...prev,
      personal: { ...prev.personal, [field]: value }
    }));
  };

  const updateExperience = (id: string, field: keyof Experience, value: any) => {
    setData(prev => ({
      ...prev,
      experience: prev.experience.map(exp => exp.id === id ? { ...exp, [field]: value } : exp)
    }));
  };

  const updateEducation = (id: string, field: keyof Education, value: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.map(edu => edu.id === id ? { ...edu, [field]: value } : edu)
    }));
  };

  // --- Styles ---
  const inputBaseClass = "bg-transparent border-none outline-none w-full transition-colors rounded px-0.5 -mx-0.5 hover:bg-blue-50 focus:bg-blue-100 focus:ring-0 placeholder-gray-300";

  return (
    <div 
      ref={containerRef}
      className="print-container bg-white w-[210mm] min-h-[297mm] mx-auto shadow-2xl p-8 md:p-12 mb-8 relative group/preview"
      style={{ boxSizing: 'border-box' }}
    >
      {/* --- Visual Page Break Guides (Hidden in Print) --- */}
      <div className="absolute inset-0 pointer-events-none z-50 no-print overflow-hidden">
        {pageBreaks.map((top, i) => (
          <div
            key={i}
            className="w-full border-b border-dashed border-red-300 relative opacity-50 group-hover/preview:opacity-100 transition-opacity"
            style={{ position: 'absolute', top: `${top}px` }}
          >
            <span className="absolute right-0 bottom-0 text-[10px] text-red-500 bg-red-50 px-1 rounded-tl">
              Page {i + 1} End (Approx)
            </span>
          </div>
        ))}
      </div>

      {/* Blue Top Line Decoration */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-blue-600 print:bg-blue-600"></div>

      {/* Header Section - Kept together */}
      <div className="flex justify-between items-start mb-10 mt-4 break-inside-avoid">
        <div className="flex-1 min-w-0 pr-6">
          <input
            type="text"
            value={personal.fullName}
            onChange={(e) => updatePersonal('fullName', e.target.value)}
            className={`${inputBaseClass} text-4xl font-bold text-gray-900 mb-2 h-auto`}
            placeholder="Your Name"
          />
          <input
            type="text"
            value={personal.jobTitle}
            onChange={(e) => updatePersonal('jobTitle', e.target.value)}
            className={`${inputBaseClass} text-xl text-blue-600 font-medium mb-4`}
            placeholder="Job Title"
          />
          
          <div className="flex flex-wrap gap-y-2 gap-x-6 text-sm text-gray-600">
            <div className="flex items-center gap-1.5 min-w-[150px]">
              <Phone size={14} className="text-blue-600 flex-shrink-0" />
              <input 
                value={personal.phone}
                onChange={(e) => updatePersonal('phone', e.target.value)}
                className={`${inputBaseClass}`}
                placeholder="Phone Number"
              />
            </div>
            <div className="flex items-center gap-1.5 min-w-[200px]">
              <Mail size={14} className="text-blue-600 flex-shrink-0" />
              <input 
                value={personal.email}
                onChange={(e) => updatePersonal('email', e.target.value)}
                className={`${inputBaseClass}`}
                placeholder="Email Address"
              />
            </div>
            <div className="flex items-center gap-1.5 min-w-[150px]">
              <MapPin size={14} className="text-blue-600 flex-shrink-0" />
              <input 
                value={personal.location}
                onChange={(e) => updatePersonal('location', e.target.value)}
                className={`${inputBaseClass}`}
                placeholder="City, Country"
              />
            </div>
          </div>
        </div>

        {personal.photoUrl && (
          <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-gray-100 shadow-sm ml-6 flex-shrink-0">
            <img 
              src={personal.photoUrl} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Summary - Avoid breaking inside summary */}
      <div className="mb-8 border-b border-gray-100 pb-6 break-inside-avoid">
        <textarea
          rows={3}
          value={personal.summary}
          onChange={(e) => updatePersonal('summary', e.target.value)}
          className={`${inputBaseClass} text-gray-700 leading-relaxed text-sm resize-none`}
          placeholder="Professional Summary..."
        />
      </div>

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
              <Briefcase size={18} />
            </div>
            Experience
          </h2>
          <div className="space-y-6">
            {experience.map((exp) => (
              /* CRITICAL: break-inside-avoid ensures a job entry moves to the next page 
                 entirely if it doesn't fit on the current page */
              <div key={exp.id} className="relative pl-2 border-l-2 border-transparent hover:border-blue-100 transition-colors break-inside-avoid">
                <div className="flex justify-between items-baseline mb-1 gap-4">
                  <input
                    value={exp.company}
                    onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                    className={`${inputBaseClass} font-bold text-gray-800`}
                    placeholder="Company"
                  />
                  <div className="text-xs text-gray-500 font-medium whitespace-nowrap flex gap-1">
                    <input
                      value={exp.startDate}
                      onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                      className="bg-transparent text-right w-20 outline-none hover:bg-blue-50 rounded"
                    />
                    <span>—</span>
                    {exp.current ? (
                      <span>Present</span>
                    ) : (
                      <input
                        value={exp.endDate}
                        onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                         className="bg-transparent w-20 outline-none hover:bg-blue-50 rounded"
                      />
                    )}
                  </div>
                </div>
                <input
                  value={exp.role}
                  onChange={(e) => updateExperience(exp.id, 'role', e.target.value)}
                  className={`${inputBaseClass} text-blue-600 font-medium text-sm mb-2`}
                  placeholder="Role"
                />
                <textarea
                  value={exp.description}
                  onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                  className={`${inputBaseClass} text-sm text-gray-600 whitespace-pre-line leading-relaxed resize-none overflow-hidden`}
                  // Rough auto-height approximation
                  rows={Math.max(2, exp.description.split('\n').length)}
                  placeholder="Describe your responsibilities..."
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Education */}
        {education.length > 0 && (
          <section className="break-inside-avoid">
            <h2 className="text-lg font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
              <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
                <GraduationCap size={18} />
              </div>
              Education
            </h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id} className="break-inside-avoid">
                  <input
                    value={edu.school}
                    onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
                    className={`${inputBaseClass} font-bold text-gray-800`}
                    placeholder="School"
                  />
                  <input
                    value={edu.degree}
                    onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                    className={`${inputBaseClass} text-gray-600 text-sm`}
                    placeholder="Degree"
                  />
                  <input
                    value={edu.year}
                    onChange={(e) => updateEducation(edu.id, 'year', e.target.value)}
                    className={`${inputBaseClass} text-gray-400 text-xs mt-0.5`}
                    placeholder="Year"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <section className="break-inside-avoid">
            <h2 className="text-lg font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
              <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
                <Code size={18} />
              </div>
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <span 
                  key={index} 
                  className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};