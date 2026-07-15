import React, { Suspense, lazy, useMemo, useState } from 'react';
import { FileCheck2, GitCompare, Languages, RotateCcw } from 'lucide-react';
import { Editor } from '../components/Editor';
import type { ResumePdfArtifact } from '../components/downloadPdf';
import type { PDFPreviewSyncState } from '../components/ExactPDFPreviewPane';
import {
  createResumePdfSnapshot,
  getAvailableResumeSections,
  normalizeResumeSectionOrder,
  selectResumeVersionForPdf,
} from '../components/resumeViewModel';
import { VersionCompareModal } from '../components/VersionCompareModal';
import { FIXED_RESUME_LAYOUT, RESUME_LOCALE_OPTIONS } from '../constants';
import type { ResumeWorkspaceV1 } from '../schemas/resumeWorkspace';
import type { ResumeData, ResumeLayoutSettings, ResumeLocale, ResumeSectionKey } from '../types';

const DownloadMenu = lazy(() => import('../components/DownloadMenu'));
const ExactPDFPreviewPane = lazy(() => import('../components/ExactPDFPreviewPane'));

interface ResumeWorkspacePageProps {
  resumeData: ResumeData;
  setResumeData: React.Dispatch<React.SetStateAction<ResumeData>>;
  workspace: ResumeWorkspaceV1 | null;
  selectedVersionId: string;
  setSelectedVersionId: React.Dispatch<React.SetStateAction<string>>;
  resumeLocale: ResumeLocale;
  setResumeLocale: React.Dispatch<React.SetStateAction<ResumeLocale>>;
  onReset: () => void;
}

export const ResumeWorkspacePage: React.FC<ResumeWorkspacePageProps> = ({
  resumeData,
  setResumeData,
  workspace,
  selectedVersionId,
  setSelectedVersionId,
  resumeLocale,
  setResumeLocale,
  onReset,
}) => {
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [finalPdfArtifact, setFinalPdfArtifact] = useState<ResumePdfArtifact | null>(null);
  const [previewSyncState, setPreviewSyncState] = useState<PDFPreviewSyncState>('stale');
  const [pdfPageCount, setPdfPageCount] = useState(0);

  const selectedTailoredVersion = useMemo(
    () => workspace?.tailoredVersions.find((version) => version.id === selectedVersionId) || null,
    [selectedVersionId, workspace],
  );
  const selectedResumeVersion = useMemo(
    () => selectResumeVersionForPdf(resumeData, workspace, selectedVersionId),
    [resumeData, selectedVersionId, workspace],
  );
  const selectedResumeData = selectedResumeVersion.data;
  const availableSectionKeys = useMemo<ResumeSectionKey[]>(
    () => getAvailableResumeSections(selectedResumeData),
    [selectedResumeData],
  );
  const effectiveLayout = useMemo<ResumeLayoutSettings>(
    () => ({
      ...FIXED_RESUME_LAYOUT,
      sectionOrder: normalizeResumeSectionOrder(FIXED_RESUME_LAYOUT.sectionOrder, availableSectionKeys),
      hiddenSections: [],
    }),
    [availableSectionKeys],
  );
  const pdfSnapshot = useMemo(
    () =>
      createResumePdfSnapshot({
        data: selectedResumeData,
        layout: effectiveLayout,
        resumeVersionId: selectedResumeVersion.id,
        resumeVersionLabel: selectedResumeVersion.label,
        locale: resumeLocale,
      }),
    [effectiveLayout, resumeLocale, selectedResumeData, selectedResumeVersion.id, selectedResumeVersion.label],
  );
  const previewStale =
    previewSyncState !== 'ready' || finalPdfArtifact?.snapshot.contentHash !== pdfSnapshot.contentHash;
  const localeFileLabel = resumeLocale === 'zh-CN' ? '中文版' : 'English';
  const pdfFileName = `${selectedResumeData.personal.fullName || 'Resume'} - ${selectedResumeVersion.label} - ${localeFileLabel}.pdf`;

  return (
    <div data-page="resume-workspace" className="flex h-full min-h-0 flex-col bg-slate-100">
      <div className="no-print flex shrink-0 flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-3 py-2 md:px-4">
        <select
          value={selectedVersionId}
          onChange={(event) => setSelectedVersionId(event.target.value)}
          className="max-w-[210px] rounded-md border border-gray-200 bg-white px-2 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
          title="选择预览和导出的版本"
        >
          <option value="master">Master Resume</option>
          {workspace?.tailoredVersions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.jobSnapshot?.title || version.id}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setIsCompareModalOpen(true)}
          disabled={!selectedTailoredVersion}
          className="flex h-9 w-9 items-center justify-center rounded-md text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
          title="版本对比"
          aria-label="版本对比"
        >
          <GitCompare size={18} />
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex h-9 w-9 items-center justify-center rounded-md text-gray-500 transition hover:bg-red-50 hover:text-red-600"
          title="重置简历"
          aria-label="重置简历"
        >
          <RotateCcw size={18} />
        </button>

        <div
          className={`ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium ${
            previewSyncState === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : previewStale
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
          role="status"
        >
          <FileCheck2 size={15} />
          <span className="hidden lg:inline">
            {previewSyncState === 'error'
              ? '预览同步失败'
              : previewStale
                ? '预览待同步，已暂停导出'
                : `预览已同步 · ${pdfPageCount || '...'} 页`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Languages size={16} className="hidden text-slate-500 sm:block" aria-hidden="true" />
          <div
            className="inline-flex overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-0.5"
            role="group"
            aria-label="简历语言版本"
          >
            {RESUME_LOCALE_OPTIONS.map((option) => {
              const selected = option.value === resumeLocale;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setResumeLocale(option.value)}
                  className={`px-2.5 py-1.5 text-sm font-medium transition ${
                    selected ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  aria-pressed={selected}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <Suspense
          fallback={
            <button className="rounded-md bg-blue-400 px-3 py-2 text-sm font-medium text-white" disabled>
              生成中...
            </button>
          }
        >
          <DownloadMenu fileName={pdfFileName} artifact={finalPdfArtifact} previewStale={previewStale} />
        </Suspense>
      </div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="no-print h-full w-full flex-shrink-0 overflow-hidden border-r border-gray-200 bg-white transition-all duration-300 md:w-[400px] lg:w-[480px]">
          <Editor data={resumeData} setData={setResumeData} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-100">
          <div className="min-h-0 flex-1">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-slate-700 p-4 text-sm text-white">
                  最终 PDF 加载中...
                </div>
              }
            >
              <ExactPDFPreviewPane
                snapshot={pdfSnapshot}
                onPageCountChange={setPdfPageCount}
                onArtifactChange={setFinalPdfArtifact}
                onSyncStateChange={setPreviewSyncState}
              />
            </Suspense>
          </div>
        </div>
      </div>

      <VersionCompareModal
        isOpen={isCompareModalOpen}
        masterResume={workspace?.masterResume || null}
        tailoredVersion={selectedTailoredVersion}
        onClose={() => setIsCompareModalOpen(false)}
      />
    </div>
  );
};
