import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from './appRoutes';
import { AppShell } from './components/AppShell';
import { ParseReviewModal } from './components/ParseReviewModal';
import { INITIAL_DATA } from './constants';
import { ImportPage } from './pages/ImportPage';
import { JDAnalysisPage } from './pages/JDAnalysisPage';
import { ResumeWorkspacePage } from './pages/ResumeWorkspacePage';
import { WorkflowContextPage } from './pages/WorkflowContextPage';
import type { ResumeWorkspaceV1 } from './schemas/resumeWorkspace';
import {
  clearResumeStorage,
  loadResumeDataForEditor,
  saveMasterResumeData,
  saveTailoredResumeVersion,
} from './storage/resumeStorage';
import { createTailoredVersionFromMockAnalysis } from './tailoring/mockFitAnalysis';
import type { ResumeData, ResumeLocale } from './types';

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
  const navigate = useNavigate();
  const [initialState] = useState(loadInitialAppState);
  const [resumeData, setResumeData] = useState<ResumeData>(initialState.resumeData);
  const [workspace, setWorkspace] = useState<ResumeWorkspaceV1 | null>(initialState.workspace);
  const [parseReviewDraft, setParseReviewDraft] = useState<ResumeData | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState('master');
  const [resumeLocale, setResumeLocale] = useState<ResumeLocale>('zh-CN');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(loadThemeMode);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', themeMode === 'dark');
    localStorage.setItem('smartResumeTheme', themeMode);
  }, [themeMode]);

  const handleReset = () => {
    if (confirm('重置所有数据？')) {
      setResumeData(INITIAL_DATA);
      setWorkspace(null);
      setSelectedVersionId('master');
      clearResumeStorage(localStorage);
    }
  };

  const handleConfirmParsedData = (confirmedData: ResumeData) => {
    const savedWorkspace = saveMasterResumeData(localStorage, confirmedData);
    setWorkspace(savedWorkspace);
    setResumeData(confirmedData);
    setParseReviewDraft(null);
    setSelectedVersionId('master');
    navigate(APP_ROUTES.resume);
    alert('Master Resume 已更新！');
  };

  const handleCreateTailoredVersion = (jdText: string) => {
    const savedMasterWorkspace = saveMasterResumeData(localStorage, resumeData);
    const { tailoredVersion } = createTailoredVersionFromMockAnalysis(
      savedMasterWorkspace.masterResume,
      jdText,
    );
    const updatedWorkspace = saveTailoredResumeVersion(localStorage, tailoredVersion);
    setWorkspace(updatedWorkspace);
    setSelectedVersionId(tailoredVersion.id);
    return tailoredVersion;
  };

  const handleOpenVersion = (versionId: string) => {
    setSelectedVersionId(versionId);
    navigate(APP_ROUTES.resume);
  };

  return (
    <>
      <Routes>
        <Route
          element={
            <AppShell
              themeMode={themeMode}
              onToggleTheme={() => setThemeMode((mode) => (mode === 'dark' ? 'light' : 'dark'))}
            />
          }
        >
          <Route index element={<Navigate to={APP_ROUTES.resume} replace />} />
          <Route
            path={APP_ROUTES.resume}
            element={
              <ResumeWorkspacePage
                resumeData={resumeData}
                setResumeData={setResumeData}
                workspace={workspace}
                selectedVersionId={selectedVersionId}
                setSelectedVersionId={setSelectedVersionId}
                resumeLocale={resumeLocale}
                setResumeLocale={setResumeLocale}
                onReset={handleReset}
              />
            }
          />
          <Route path={APP_ROUTES.import} element={<ImportPage onImport={setParseReviewDraft} />} />
          <Route
            path={APP_ROUTES.jdAnalysis}
            element={
              <JDAnalysisPage
                currentData={resumeData}
                onCreateVersion={handleCreateTailoredVersion}
                onOpenVersion={handleOpenVersion}
              />
            }
          />
          <Route
            path={APP_ROUTES.optimization}
            element={
              <WorkflowContextPage
                mode="optimization"
                resumeData={resumeData}
                workspace={workspace}
                selectedVersionId={selectedVersionId}
                onSelectVersion={(versionId) => setSelectedVersionId(versionId || 'master')}
                onOpenJdAnalysis={() => navigate(APP_ROUTES.jdAnalysis)}
              />
            }
          />
          <Route
            path={APP_ROUTES.interview}
            element={
              <WorkflowContextPage
                mode="interview"
                resumeData={resumeData}
                workspace={workspace}
                selectedVersionId={selectedVersionId}
                onSelectVersion={(versionId) => setSelectedVersionId(versionId || 'master')}
                onOpenJdAnalysis={() => navigate(APP_ROUTES.jdAnalysis)}
              />
            }
          />
          <Route path="*" element={<Navigate to={APP_ROUTES.resume} replace />} />
        </Route>
      </Routes>

      {parseReviewDraft ? (
        <ParseReviewModal
          key={`${parseReviewDraft.personal.fullName}-${parseReviewDraft.personal.email}`}
          currentData={resumeData}
          draftData={parseReviewDraft}
          onCancel={() => setParseReviewDraft(null)}
          onConfirm={handleConfirmParsedData}
        />
      ) : null}
    </>
  );
};

export default App;
