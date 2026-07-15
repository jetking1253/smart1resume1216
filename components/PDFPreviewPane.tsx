import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, FileText, FolderKanban, GraduationCap, Wrench } from 'lucide-react';
import { DEFAULT_RESUME_LAYOUT, DEFAULT_RESUME_SECTION_ORDER } from '../constants';
import type {
  Education,
  Experience,
  PersonalDetails,
  Project,
  ResumeData,
  ResumeLayoutSettings,
  ResumeSectionKey,
  CustomSection,
} from '../types';
import { buildSkillGroups } from '../parsers/skillPresentation';

interface PDFPreviewPaneProps {
  data: ResumeData;
  editable?: boolean;
  setData?: React.Dispatch<React.SetStateAction<ResumeData>>;
  layout?: ResumeLayoutSettings;
  setLayout?: React.Dispatch<React.SetStateAction<ResumeLayoutSettings>>;
  onPageCountChange?: (pageCount: number) => void;
  active?: boolean;
}

type EditableTextProps = {
  value: string;
  placeholder: string;
  className: string;
  style?: React.CSSProperties;
  multiline?: boolean;
  editable: boolean;
  onChange?: (value: string) => void;
};

const formatDateRange = (startDate: string, endDate: string, current: boolean) => {
  if (!startDate && !endDate && !current) return '';
  return `${startDate}${startDate || endDate || current ? ' - ' : ''}${current ? '至今' : endDate}`;
};

const EditableText: React.FC<EditableTextProps> = ({
  value,
  placeholder,
  className,
  style,
  multiline = false,
  editable,
  onChange,
}) => {
  const handleBlur = (event: React.FocusEvent<HTMLElement>) => {
    const nextValue = event.currentTarget.innerText.trim();
    if (nextValue !== value) onChange?.(nextValue);
  };

  const commonProps = {
    className: `resume-editable rounded-sm outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-200 ${className}`,
    contentEditable: editable,
    'data-empty': value ? 'false' : 'true',
    'data-placeholder': placeholder,
    onBlur: handleBlur,
    style,
    suppressContentEditableWarning: true,
  };

  return multiline ? <div {...commonProps}>{value}</div> : <span {...commonProps}>{value}</span>;
};

const updateById = <T extends { id: string }>(items: T[], id: string, patch: Partial<T>) =>
  items.map((item) => (item.id === id ? { ...item, ...patch } : item));

const A4_PREVIEW_HEIGHT = 1123;

const PDFPreviewPane: React.FC<PDFPreviewPaneProps> = ({
  data,
  editable = false,
  setData,
  layout = DEFAULT_RESUME_LAYOUT,
  setLayout,
  onPageCountChange,
  active = true,
}) => {
  const { personal, experience, projects, education, skills } = data;
  const canEdit = editable && Boolean(setData);
  const fontSize = (multiplier: number) => `${layout.baseFontSize * multiplier}px`;
  const lineHeight = (multiplier: number) => layout.baseFontSize * multiplier;
  const scaledLineHeight = (fontMultiplier: number) =>
    `${layout.baseFontSize * fontMultiplier * layout.lineHeight}px`;
  const sectionOrder = layout.sectionOrder || DEFAULT_RESUME_SECTION_ORDER;
  const hiddenSections = layout.hiddenSections || [];
  const skillGroups = buildSkillGroups(skills);
  const pageRef = useRef<HTMLDivElement>(null);
  const [previewPageCount, setPreviewPageCount] = useState(1);
  const photoDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPositionX: number;
    startPositionY: number;
    pageWidth: number;
    pageHeight: number;
  } | null>(null);
  const visible = (section: ResumeSectionKey) => !hiddenSections.includes(section);

  useEffect(() => {
    if (!active) return;
    const page = pageRef.current;
    if (!page) return;

    const updatePageCount = () => {
      const pageCount = Math.max(1, Math.ceil(page.scrollHeight / A4_PREVIEW_HEIGHT));
      setPreviewPageCount(pageCount);
      onPageCountChange?.(pageCount);
    };

    updatePageCount();
    const observer = new ResizeObserver(updatePageCount);
    observer.observe(page);
    return () => observer.disconnect();
  }, [active, data, layout, onPageCountChange]);
  const sectionTextStyle = () => ({
    fontSize: fontSize(1),
    lineHeight: `${lineHeight(layout.lineHeight)}px`,
  });
  const sectionShellStyle = (section: ResumeSectionKey) => ({
    order: sectionPosition(section),
    marginBottom: `${layout.sectionSpacing}px`,
  });
  const sectionPosition = (section: ResumeSectionKey) => {
    const index = sectionOrder.indexOf(section);
    if (index !== -1) return index;
    const defaultIndex = DEFAULT_RESUME_SECTION_ORDER.findIndex((defaultSection) => defaultSection === section);
    return defaultIndex === -1 ? DEFAULT_RESUME_SECTION_ORDER.length : defaultIndex;
  };

  const updatePersonal = <K extends keyof PersonalDetails>(field: K, value: PersonalDetails[K]) => {
    setData?.((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const updateExperience = <K extends keyof Experience>(id: string, field: K, value: Experience[K]) => {
    setData?.((prev) => ({
      ...prev,
      experience: updateById(prev.experience, id, { [field]: value } as Partial<Experience>),
    }));
  };

  const updateProject = <K extends keyof Project>(id: string, field: K, value: Project[K]) => {
    setData?.((prev) => ({
      ...prev,
      projects: updateById(prev.projects, id, { [field]: value } as Partial<Project>),
    }));
  };

  const updateEducation = <K extends keyof Education>(id: string, field: K, value: Education[K]) => {
    setData?.((prev) => ({
      ...prev,
      education: updateById(prev.education, id, { [field]: value } as Partial<Education>),
    }));
  };

  const updateSkill = (index: number, value: string) => {
    setData?.((prev) => ({
      ...prev,
      skills: prev.skills.map((skill, skillIndex) => (skillIndex === index ? value : skill)).filter(Boolean),
    }));
  };

  const updateCustomSection = <K extends keyof CustomSection>(id: string, field: K, value: CustomSection[K]) => {
    setData?.((prev) => ({
      ...prev,
      customSections: updateById(prev.customSections, id, { [field]: value } as Partial<CustomSection>),
    }));
  };

  const startPhotoDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!setLayout || !pageRef.current) return;

    const pageRect = pageRef.current.getBoundingClientRect();
    photoDragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPositionX: layout.photoPositionX,
      startPositionY: layout.photoPositionY,
      pageWidth: pageRect.width,
      pageHeight: pageRect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const movePhoto = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = photoDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !setLayout) return;

    const horizontalSpace = Math.max(1, drag.pageWidth - layout.photoSize);
    const verticalSpace = Math.max(1, drag.pageHeight - layout.photoSize);
    const photoPositionX = Math.min(
      1,
      Math.max(0, drag.startPositionX + (event.clientX - drag.startClientX) / horizontalSpace),
    );
    const photoPositionY = Math.min(
      1,
      Math.max(0, drag.startPositionY + (event.clientY - drag.startClientY) / verticalSpace),
    );

    setLayout((prev) => ({ ...prev, photoPositionX, photoPositionY }));
  };

  const stopPhotoDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (photoDragRef.current?.pointerId !== event.pointerId) return;
    photoDragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <div className="print-area h-full w-full overflow-auto bg-slate-200 p-4">
      <div
        ref={pageRef}
        className="resume-page relative mx-auto min-h-[1123px] w-[794px] max-w-full bg-white text-slate-700 shadow-lg outline outline-1 outline-slate-300"
        data-resume-page
        style={{ fontFamily: layout.fontFamily, fontSize: fontSize(1) }}
      >
        <div className="h-[7px] bg-blue-600" />
        {Array.from({ length: previewPageCount }, (_, index) => (
          <div
            key={`print-boundary-${index + 1}`}
            className="print-boundary pointer-events-none absolute left-0 right-0 z-20 border-t border-dashed border-slate-400/70"
            data-print-boundary={index + 1}
            style={{ top: `${(index + 1) * A4_PREVIEW_HEIGHT - 1}px` }}
            aria-hidden="true"
          >
            <span className="absolute bottom-1 right-2 bg-white/90 px-1.5 text-[10px] font-medium text-slate-400">
              第 {index + 1} 页 A4 参考边界
            </span>
          </div>
        ))}
        {personal.photoUrl && visible('personal') ? (
          <div
            className={`absolute z-10 overflow-hidden rounded-full bg-white shadow-sm ring-2 ring-white ${setLayout ? 'cursor-move touch-none outline outline-2 outline-blue-400/70' : ''}`}
            data-resume-photo
            data-photo-position-x={layout.photoPositionX}
            data-photo-position-y={layout.photoPositionY}
            data-photo-size={layout.photoSize}
            style={{
              width: `${layout.photoSize}px`,
              height: `${layout.photoSize}px`,
              left: `calc(${layout.photoPositionX * 100}% - ${layout.photoPositionX * layout.photoSize}px)`,
              top: `calc(${layout.photoPositionY * 100}% - ${layout.photoPositionY * layout.photoSize}px)`,
            }}
            onPointerDown={startPhotoDrag}
            onPointerMove={movePhoto}
            onPointerUp={stopPhotoDrag}
            onPointerCancel={stopPhotoDrag}
            title={setLayout ? '拖动照片调整位置' : undefined}
            aria-label={setLayout ? '拖动照片调整位置' : undefined}
          >
            <img src={personal.photoUrl} alt="个人照片" draggable={false} className="h-full w-full select-none object-cover" />
          </div>
        ) : null}
        <div className="px-14 py-10">
          <div className="flex flex-col">
            {visible('personal') ? (
              <section
                data-section="personal"
                className="break-inside-avoid"
                style={{ ...sectionShellStyle('personal'), ...sectionTextStyle() }}
              >
                <header className={`flex min-h-[80px] items-start justify-between gap-8 ${personal.photoUrl ? 'pr-24' : ''}`}>
                  <div className="min-w-0 flex-1">
                    <h1
                      className="break-words text-slate-950"
                      style={{ fontSize: fontSize(2.125), lineHeight: scaledLineHeight(2.125) }}
                    >
                      <EditableText
                        value={personal.fullName}
                        placeholder="Your Name"
                        className="block min-h-[42px]"
                        editable={canEdit}
                        onChange={(value) => updatePersonal('fullName', value)}
                      />
                    </h1>
                    <p
                      className="mt-1 break-words text-blue-600"
                      style={{ fontSize: fontSize(1.125), lineHeight: scaledLineHeight(1.125) }}
                    >
                      <EditableText
                        value={personal.jobTitle}
                        placeholder="Job Title"
                        className="block min-h-[24px]"
                        editable={canEdit}
                        onChange={(value) => updatePersonal('jobTitle', value)}
                      />
                    </p>
                  </div>
                </header>

                <div
                  className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-slate-600"
                  style={{ fontSize: fontSize(0.94), lineHeight: scaledLineHeight(0.94) }}
                >
                  <span>
                    电话:{' '}
                    <EditableText
                      value={personal.phone}
                      placeholder="Phone"
                      className="inline-block min-w-[80px]"
                      editable={canEdit}
                      onChange={(value) => updatePersonal('phone', value)}
                    />
                  </span>
                  <span>
                    邮箱:{' '}
                    <EditableText
                      value={personal.email}
                      placeholder="Email"
                      className="inline-block min-w-[120px]"
                      editable={canEdit}
                      onChange={(value) => updatePersonal('email', value)}
                    />
                  </span>
                  <span>
                    地点:{' '}
                    <EditableText
                      value={personal.location}
                      placeholder="Location"
                      className="inline-block min-w-[80px]"
                      editable={canEdit}
                      onChange={(value) => updatePersonal('location', value)}
                    />
                  </span>
                </div>
              </section>
            ) : null}
            {personal.summary && visible('summary') ? (
              <section
                data-section="summary"
                className="text-slate-700"
                style={{
                  ...sectionShellStyle('summary'),
                  ...sectionTextStyle(),
                }}
             >
              <h2 className="mb-3 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950" style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}>
                <FileText className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                <span>个人总结</span>
              </h2>
               <EditableText
                 value={personal.summary}
                  placeholder="Professional summary"
                  className="block min-h-[28px] whitespace-pre-wrap"
                  multiline
                  editable={canEdit}
                  onChange={(value) => updatePersonal('summary', value)}
                />
              </section>
            ) : null}

            {experience.length > 0 && visible('experience') ? (
            <section data-section="experience" className="break-inside-avoid" style={sectionShellStyle('experience')}>
              <h2 className="mb-5 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950" style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}>
                <Briefcase className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                <span>工作经历</span>
              </h2>
              <div className="space-y-6">
                {experience.map((exp) => (
                  <article key={exp.id} className="break-inside-avoid">
                    <div className="mb-1 flex items-start justify-between gap-6">
                      <div className="min-w-0">
                        <h3 className="break-words text-slate-900" style={{ fontSize: fontSize(1.125), lineHeight: 1.25 }}>
                          <EditableText
                            value={exp.company}
                            placeholder="Company"
                            className="block min-h-[24px]"
                            editable={canEdit}
                            onChange={(value) => updateExperience(exp.id, 'company', value)}
                          />
                        </h3>
                        <p className="mt-1 break-words text-blue-600" style={{ fontSize: fontSize(1), lineHeight: 1.35 }}>
                          <EditableText
                            value={exp.role}
                            placeholder="Role"
                            className="block min-h-[22px]"
                            editable={canEdit}
                            onChange={(value) => updateExperience(exp.id, 'role', value)}
                          />
                        </p>
                      </div>
                      <p className="flex-shrink-0 text-right text-slate-500" style={{ fontSize: fontSize(0.94), lineHeight: 1.35 }}>
                        {formatDateRange(exp.startDate, exp.endDate, exp.current)}
                      </p>
                    </div>
                    <EditableText
                      value={exp.description}
                      placeholder="Experience description"
                      className="mt-3 block min-h-[28px] whitespace-pre-wrap text-slate-600"
                      style={sectionTextStyle()}
                      multiline
                      editable={canEdit}
                      onChange={(value) => updateExperience(exp.id, 'description', value)}
                    />
                  </article>
                ))}
              </div>
            </section>
            ) : null}

            {projects.length > 0 && visible('projects') ? (
            <section data-section="projects" className="break-inside-avoid" style={sectionShellStyle('projects')}>
              <h2 className="mb-5 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950" style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}>
                <FolderKanban className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                <span>项目经历</span>
              </h2>
              <div className="space-y-6">
                {projects.map((project) => (
                  <article key={project.id} className="break-inside-avoid">
                    <div className="mb-1 flex items-start justify-between gap-6">
                      <div className="min-w-0">
                        <h3 className="break-words text-slate-900" style={{ fontSize: fontSize(1.125), lineHeight: 1.25 }}>
                          <EditableText
                            value={project.name}
                            placeholder="Project"
                            className="block min-h-[24px]"
                            editable={canEdit}
                            onChange={(value) => updateProject(project.id, 'name', value)}
                          />
                        </h3>
                        <p className="mt-1 break-words text-blue-600" style={{ fontSize: fontSize(1), lineHeight: 1.35 }}>
                          <EditableText
                            value={project.role}
                            placeholder="Project role"
                            className="block min-h-[22px]"
                            editable={canEdit}
                            onChange={(value) => updateProject(project.id, 'role', value)}
                          />
                        </p>
                      </div>
                      <p className="flex-shrink-0 text-right text-slate-500" style={{ fontSize: fontSize(0.94), lineHeight: 1.35 }}>
                        {formatDateRange(project.startDate, project.endDate, project.current)}
                      </p>
                    </div>
                    <EditableText
                      value={project.description}
                      placeholder="Project description"
                      className="mt-3 block min-h-[28px] whitespace-pre-wrap text-slate-600"
                      style={sectionTextStyle()}
                      multiline
                      editable={canEdit}
                      onChange={(value) => updateProject(project.id, 'description', value)}
                    />
                  </article>
                ))}
              </div>
            </section>
            ) : null}

            {education.length > 0 && visible('education') ? (
              <section data-section="education" className="break-inside-avoid" style={sectionShellStyle('education')}>
                <h2 className="mb-5 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950" style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}>
                  <GraduationCap className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                  <span>教育经历</span>
                </h2>
                <div className="space-y-4">
                  {education.map((edu) => (
                    <article key={edu.id} className="break-inside-avoid">
                      <h3 className="break-words text-slate-900" style={{ fontSize: fontSize(1.125), lineHeight: 1.25 }}>
                        <EditableText
                          value={edu.school}
                          placeholder="School"
                          className="block min-h-[24px]"
                          editable={canEdit}
                          onChange={(value) => updateEducation(edu.id, 'school', value)}
                        />
                      </h3>
                      <p className="mt-1 break-words text-slate-600" style={{ fontSize: fontSize(1), lineHeight: 1.35 }}>
                        <EditableText
                          value={edu.degree}
                          placeholder="Degree"
                          className="block min-h-[22px]"
                          editable={canEdit}
                          onChange={(value) => updateEducation(edu.id, 'degree', value)}
                        />
                      </p>
                      <p className="mt-1 text-slate-400" style={{ fontSize: fontSize(0.94), lineHeight: 1.35 }}>
                        <EditableText
                          value={edu.year}
                          placeholder="Year"
                          className="inline-block min-w-[48px]"
                          editable={canEdit}
                          onChange={(value) => updateEducation(edu.id, 'year', value)}
                        />
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {skillGroups.length > 0 && visible('skills') ? (
              <section data-section="skills" className="break-inside-avoid" style={sectionShellStyle('skills')}>
                <h2 className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950" style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}>
                  <Wrench className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                  <span>专业技能</span>
                </h2>
                <div className="space-y-2.5">
                  {skillGroups.map((group) => (
                    <div key={group.name} className="grid grid-cols-[92px_1fr] gap-3 text-slate-700" style={sectionTextStyle()}>
                      <div className="font-semibold text-slate-900">{group.name}</div>
                      <div className="flex flex-wrap gap-x-2 gap-y-1">
                        {group.skills.map((skill, index) => {
                          const sourceIndex = skills.indexOf(skill);
                          return (
                            <span key={`${group.name}-${skill}`} className="inline-flex items-center">
                              <EditableText
                                value={skill}
                                placeholder="Skill"
                                className="inline-block min-w-[24px]"
                                editable={canEdit && sourceIndex >= 0}
                                onChange={(value) => updateSkill(sourceIndex, value)}
                              />
                              {index < group.skills.length - 1 ? <span className="ml-2 text-slate-300">/</span> : null}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
            {data.customSections.map((section) => {
              const sectionKey = `custom:${section.id}` as ResumeSectionKey;
              if (!visible(sectionKey)) return null;

              return (
                <section
                  key={section.id}
                  data-section={sectionKey}
                  className="break-inside-avoid"
                  style={sectionShellStyle(sectionKey)}
                >
                  <h2
                    className="mb-5 flex items-center gap-2 border-b border-slate-200 pb-2 tracking-normal text-slate-950"
                    style={{ fontSize: fontSize(1.375), lineHeight: 1.2 }}
                  >
                    <FileText className="shrink-0 text-blue-600" size={18} strokeWidth={1.7} />
                    <EditableText
                      value={section.title}
                      placeholder="Custom section"
                      className="inline-block min-h-[26px]"
                      editable={canEdit}
                      onChange={(value) => updateCustomSection(section.id, 'title', value)}
                    />
                  </h2>
                  <EditableText
                    value={section.content}
                    placeholder="Custom section content"
                    className="block min-h-[28px] whitespace-pre-wrap text-slate-600"
                    style={sectionTextStyle()}
                    multiline
                    editable={canEdit}
                    onChange={(value) => updateCustomSection(section.id, 'content', value)}
                  />
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PDFPreviewPane;
