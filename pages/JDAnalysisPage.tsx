import React, { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, Check, Loader2, Target } from 'lucide-react';
import {
  legacyResumeDataToMasterResume,
  type TailoredResumeVersion,
} from '../schemas/resumeWorkspace';
import { analyzeMockFit, type MockFitAnalysis } from '../tailoring/mockFitAnalysis';
import type { ResumeData } from '../types';

interface JDAnalysisPageProps {
  currentData: ResumeData;
  onCreateVersion: (jdText: string) => TailoredResumeVersion;
  onOpenVersion: (versionId: string) => void;
}

export const JDAnalysisPage: React.FC<JDAnalysisPageProps> = ({
  currentData,
  onCreateVersion,
  onOpenVersion,
}) => {
  const [jdText, setJdText] = useState('');
  const [analysis, setAnalysis] = useState<MockFitAnalysis | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createdVersionId, setCreatedVersionId] = useState('');
  const [error, setError] = useState('');

  const masterResume = useMemo(() => legacyResumeDataToMasterResume(currentData), [currentData]);
  const canAnalyze = jdText.trim().length > 0;

  const handleAnalyze = () => {
    setError('');
    setCreatedVersionId('');
    if (!canAnalyze) {
      setError('请先粘贴一份 JD。');
      return;
    }
    setAnalysis(analyzeMockFit(masterResume, jdText));
  };

  const handleCreateVersion = () => {
    setError('');
    if (!analysis?.hasVisibleChanges) {
      setError('当前 JD 没有识别出可安全应用的简历差异，请补充明确的岗位名称和技能要求。');
      return;
    }

    setIsCreating(true);
    try {
      const tailoredVersion = onCreateVersion(jdText);
      setCreatedVersionId(tailoredVersion.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建 JD 版本失败。');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div data-page="jd-analysis" className="h-full overflow-y-auto bg-slate-100">
      <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 py-6 md:px-8 md:py-8">
        <div className="mb-5">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <Target className="text-blue-600" size={22} />
            JD 匹配分析
          </h1>
          <p className="mt-1 text-sm text-gray-500">Master Resume · {currentData.personal.fullName || '未命名简历'}</p>
        </div>

        <section className="grid min-h-[620px] flex-1 grid-cols-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm lg:grid-cols-[420px_1fr]" aria-label="JD 分析工作区">
          <div className="border-b border-gray-200 bg-gray-50 p-5 lg:border-b-0 lg:border-r md:p-6">
            <label className="mb-2 block text-xs font-semibold uppercase text-gray-500" htmlFor="jd-text">
              Job Description
            </label>
            <textarea
              id="jd-text"
              value={jdText}
              onChange={(event) => {
                setJdText(event.target.value);
                setAnalysis(null);
                setCreatedVersionId('');
              }}
              className="h-[420px] w-full resize-y rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-700 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-500"
              placeholder="粘贴 JD 文本..."
            />
            {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p> : null}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className="mt-4 w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              分析匹配度
            </button>
          </div>

          <div className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-5 md:p-6">
              {analysis ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-4 border-b border-gray-100 pb-5">
                    <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-md border border-blue-100 bg-blue-50">
                      <span className="text-2xl font-bold text-blue-700">{analysis.score}</span>
                      <span className="text-xs text-blue-500">匹配分</span>
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-gray-900">
                        {analysis.jobSnapshot.title || '未命名 JD'}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {analysis.jobSnapshot.requirements.length} 条要求 · {analysis.patches.length} 个 patch
                      </p>
                      <p className={`mt-1 text-sm ${analysis.hasVisibleChanges ? 'text-green-700' : 'text-amber-700'}`}>
                        {analysis.hasVisibleChanges
                          ? `按匹配强度排序，隐藏 ${analysis.patches.filter((patch) => patch.operation === 'deemphasize').length} 项未匹配技能`
                          : '没有识别到可安全应用的差异'}
                      </p>
                    </div>
                  </div>

                  <section>
                    <h3 className="mb-2 text-sm font-semibold text-gray-700">要求匹配</h3>
                    <div className="space-y-2">
                      {analysis.requirementMatches.map((match) => (
                        <div key={match.requirementId} className="rounded-md border border-gray-200 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium text-gray-800">{match.requirementText}</p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-1 text-xs ${
                                match.matchedTargetIds.length
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {match.matchedTargetIds.length ? '已有证据' : '无证据'}
                            </span>
                          </div>
                          {match.matchedTerms.length ? (
                            <p className="mt-2 text-xs text-gray-500">匹配词：{match.matchedTerms.join(', ')}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-2 text-sm font-semibold text-gray-700">版本 patches</h3>
                    {analysis.patches.length ? (
                      <div className="space-y-2">
                        {analysis.patches.map((patch) => (
                          <div key={patch.id} className="rounded-md border border-gray-200 bg-gray-50 p-3">
                            <div className="mb-1 flex items-center gap-2 text-xs text-gray-500">
                              <Briefcase size={14} />
                              <span>{patch.operation}</span>
                              <span>{patch.riskLevel}</span>
                            </div>
                            <p className="text-sm text-gray-800">{patch.originalText}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">没有可安全生成的 patch。</p>
                    )}
                  </section>
                </div>
              ) : (
                <div className="flex h-full min-h-72 items-center justify-center text-sm text-gray-500">
                  等待 JD 分析
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 bg-white px-5 py-4 md:px-6">
              <div className="min-w-0 text-sm text-gray-500">
                {createdVersionId ? <span className="text-green-700">JD 版本已创建</span> : null}
              </div>
              <div className="flex gap-2">
                {createdVersionId ? (
                  <button
                    type="button"
                    onClick={() => onOpenVersion(createdVersionId)}
                    className="flex items-center gap-2 rounded-md border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
                  >
                    查看版本
                    <ArrowRight size={16} />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleCreateVersion}
                  disabled={!analysis || !analysis.hasVisibleChanges || isCreating}
                  className="flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCreating ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                  创建 JD 版本
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
