import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { RotateCcw, FileText, Sparkles, Target, GitCompare, Moon, Sun, FileCheck2, Languages } from 'lucide-react';
import { Editor } from './components/Editor';
import { ImportModal } from './components/ImportModal';
import { JDAnalysisModal } from './components/JDAnalysisModal';
import { ParseReviewModal } from './components/ParseReviewModal';
import { VersionCompareModal } from './components/VersionCompareModal';
import type { ResumeData, ResumeLayoutSettings, ResumeLocale, ResumeSectionKey } from './types';
import {
  FIXED_RESUME_LAYOUT,
  INITIAL_DATA,
  RESUME_LOCALE_OPTIONS,
  TRANSLATIONS,
} from './constants';
import {
  clearResumeStorage,
  loadResumeDataForEditor,
  saveMasterResumeData,
  saveTailoredResumeVersion,
} from './storage/resumeStorage';
import { createTailoredVersionFromMockAnalysis } from './tailoring/mockFitAnalysis';
import type { ResumeWorkspaceV1 } from './schemas/resumeWorkspace';
import type { ResumePdfArtifact } from './components/downloadPdf';
import type { PDFPreviewSyncState } from './components/ExactPDFPreviewPane';
import {
  createResumePdfSnapshot,
  getAvailableResumeSections,
  normalizeResumeSectionOrder,
  selectResumeVersionForPdf,
} from './components/resumeViewModel';

const DownloadMenu = lazy(() => import('./components/DownloadMenu'));
const ExactPDFPreviewPane = lazy(() => import('./components/ExactPDFPreviewPane'));

const loadInitialAppState = () => {
  const result = loadResumeDataForEditor(localStorage, INITIAL_DATA);
  return {
    resumeData: result.resumeData,
    workspace: result.workspace,
  };
};

const loadThemeMode = () => {
  const savedTheme = localStorage.getItem('smartResumeTheme');
  if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const App: React.FC = () => {
  // State
  const [initialState] = useState(loadInitialAppState);
  const [resumeData, setResumeData] = useState<ResumeData>(initialState.resumeData);
  const [workspace, setWorkspace] = useState<ResumeWorkspaceV1 | null>(initialState.workspace);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isJDModalOpen, setIsJDModalOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [parseReviewDraft, setParseReviewDraft] = useState<ResumeData | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState('master');
  const [resumeLocale, setResumeLocale] = useState<ResumeLocale>('zh-CN');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(loadThemeMode);
  const [finalPdfArtifact, setFinalPdfArtifact] = useState<ResumePdfArtifact | null>(null);
  const [previewSyncState, setPreviewSyncState] = useState<PDFPreviewSyncState>('stale');
  const [pdfPageCount, setPdfPageCount] = useState(0);

  const t = TRANSLATIONS.zh;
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

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', themeMode === 'dark');
    localStorage.setItem('smartResumeTheme', themeMode);
  }, [themeMode]);

  // Handlers
  const handleReset = () => {
    if (confirm('重置所有数据？')) {
      setResumeData(INITIAL_DATA);
      setWorkspace(null);
      setSelectedVersionId('master');
      clearResumeStorage(localStorage);
    }
  };

  const handleImportData = (newData: ResumeData) => {
    setParseReviewDraft(newData);
  };

  const handleConfirmParsedData = (confirmedData: ResumeData) => {
    const savedWorkspace = saveMasterResumeData(localStorage, confirmedData);
    setWorkspace(savedWorkspace);
    setResumeData(confirmedData);
    setParseReviewDraft(null);
    setSelectedVersionId('master');
    alert('Master Resume 已更新！');
  };

  const handleCreateTailoredVersion = (jdText: string) => {
    const workspace = saveMasterResumeData(localStorage, resumeData);
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(workspace.masterResume, jdText);
    const updatedWorkspace = saveTailoredResumeVersion(localStorage, tailoredVersion);
    setWorkspace(updatedWorkspace);
    setSelectedVersionId(tailoredVersion.id);
    return tailoredVersion;
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-slate-100">
      {/* Header - Hidden when printing */}
      <header className="no-print h-16 bg-white border-b border-gray-200 shadow-sm z-10 flex items-center justify-between px-4 md:px-6 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white shadow-blue-200">
            <FileText size={20} />
          </div>
          <h1 className="text-lg md:text-xl font-bold text-gray-800 hidden sm:block">{t.title}</h1>
        </div>
        
        <div className="flex items-center gap-2 md:gap-3">
           {/* Smart Import Button */}
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-md transition border border-purple-100"
          >
            <Sparkles size={16} />
            <span className="hidden lg:inline">{t.import}</span>
          </button>

          <button
            onClick={() => setIsJDModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition border border-blue-100"
          >
            <Target size={16} />
            <span className="hidden lg:inline">JD 分析</span>
          </button>

          <select
            value={selectedVersionId}
            onChange={(event) => setSelectedVersionId(event.target.value)}
            className="max-w-[180px] rounded-md border border-gray-200 bg-white px-2 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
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
            onClick={() => setIsCompareModalOpen(true)}
            disabled={!selectedTailoredVersion}
            className="p-2 md:px-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition disabled:opacity-40 disabled:cursor-not-allowed"
            title="版本对比"
          >
            <GitCompare size={18} />
          </button>

          <button 
            onClick={handleReset}
            className="p-2 md:px-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition"
            title={t.reset}
          >
            <RotateCcw size={18} />
          </button>

          <button
            type="button"
            onClick={() => setThemeMode((mode) => (mode === 'dark' ? 'light' : 'dark'))}
            className="p-2 md:px-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition"
            title={themeMode === 'dark' ? '切换到浅色模式' : '切换到暗夜模式'}
            aria-label={themeMode === 'dark' ? '切换到浅色模式' : '切换到暗夜模式'}
          >
            {themeMode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <Suspense
            fallback={
              <button className="px-3 md:px-4 py-2 text-sm font-medium text-white bg-blue-400 rounded-md" disabled>
                生成中...
              </button>
            }
          >
            <DownloadMenu
              fileName={pdfFileName}
              artifact={finalPdfArtifact}
              previewStale={previewStale}
            />
          </Suspense>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden h-[calc(100vh-64px)] relative">
        {/* Left Panel: Editor - Hidden when printing */}
        <div className="no-print w-full md:w-[400px] lg:w-[480px] flex-shrink-0 border-r border-gray-200 bg-white h-full overflow-hidden transition-all duration-300">
          <Editor data={resumeData} setData={setResumeData} />
        </div>

        {/* Right Panel: Real-time page preview */}
        <div className="flex-1 min-w-0 bg-slate-100 overflow-hidden flex flex-col">
          <div className="no-print flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2">
            <div
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium ${
                previewSyncState === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : previewStale
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
              role="status"
            >
              <FileCheck2 size={15} />
              {previewSyncState === 'error'
                ? '预览同步失败'
                : previewStale
                  ? '预览待同步，已暂停导出'
                  : `预览已同步 · ${pdfPageCount || '...'} 页`}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Languages size={16} className="text-slate-500" aria-hidden="true" />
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
                      className={`px-3 py-1.5 text-sm font-medium transition ${
                        selected
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                      aria-pressed={selected}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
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
      </main>

      {/* Modals */}
      <ImportModal 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        onImport={handleImportData}
      />
      {parseReviewDraft ? (
        <ParseReviewModal
          key={`${parseReviewDraft.personal.fullName}-${parseReviewDraft.personal.email}`}
          currentData={resumeData}
          draftData={parseReviewDraft}
          onCancel={() => setParseReviewDraft(null)}
          onConfirm={handleConfirmParsedData}
        />
      ) : null}
      <JDAnalysisModal
        isOpen={isJDModalOpen}
        currentData={resumeData}
        onClose={() => setIsJDModalOpen(false)}
        onCreateVersion={handleCreateTailoredVersion}
      />
      <VersionCompareModal
        isOpen={isCompareModalOpen}
        masterResume={workspace?.masterResume || null}
        tailoredVersion={selectedTailoredVersion}
        onClose={() => setIsCompareModalOpen(false)}
      />
    </div>
  );
};

export default App;
