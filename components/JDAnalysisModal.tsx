import React, { useMemo, useState } from 'react';
import { Briefcase, Check, Loader2, Target, X } from 'lucide-react';
import type { ResumeData } from '../types';
import { legacyResumeDataToMasterResume, type TailoredResumeVersion } from '../schemas/resumeWorkspace';
import { analyzeMockFit, type MockFitAnalysis } from '../tailoring/mockFitAnalysis';

interface JDAnalysisModalProps {
  isOpen: boolean;
  currentData: ResumeData;
  onClose: () => void;
  onCreateVersion: (jdText: string) => TailoredResumeVersion;
}

export const JDAnalysisModal: React.FC<JDAnalysisModalProps> = ({
  isOpen,
  currentData,
  onClose,
  onCreateVersion,
}) => {
  const [jdText, setJdText] = useState('');
  const [analysis, setAnalysis] = useState<MockFitAnalysis | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createdVersionId, setCreatedVersionId] = useState('');
  const [error, setError] = useState('');

  const masterResume = useMemo(() => legacyResumeDataToMasterResume(currentData), [currentData]);
  const canAnalyze = jdText.trim().length > 0;

  if (!isOpen) return null;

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
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Target className="text-blue-600" size={20} />
              JD 匹配分析
            </h2>
            <p className="text-sm text-gray-500 mt-1">基于当前 Master Resume 创建 JD 专用版本</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] flex-1 min-h-0">
          <div className="p-6 border-r border-gray-100 bg-gray-50 overflow-y-auto">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Job Description</label>
            <textarea
              value={jdText}
              onChange={(event) => {
                setJdText(event.target.value);
                setAnalysis(null);
                setCreatedVersionId('');
              }}
              className="w-full h-72 p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none text-sm text-gray-700 bg-white"
              placeholder="粘贴 JD 文本..."
            />
            {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p> : null}
            <button
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className="mt-4 w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              分析匹配度
            </button>
          </div>

          <div className="p-6 overflow-y-auto">
            {analysis ? (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-lg bg-blue-50 border border-blue-100 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-blue-700">{analysis.score}</span>
                    <span className="text-xs text-blue-500">匹配分</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">{analysis.jobSnapshot.title || '未命名 JD'}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      识别 {analysis.jobSnapshot.requirements.length} 条要求，生成 {analysis.patches.length} 个安全 patch
                    </p>
                    <p className={`text-sm mt-1 ${analysis.hasVisibleChanges ? 'text-green-700' : 'text-amber-700'}`}>
                      {analysis.hasVisibleChanges
                        ? `将按匹配强度排序，并隐藏 ${analysis.patches.filter((patch) => patch.operation === 'deemphasize').length} 项未匹配技能`
                        : '当前分析不会产生可见差异，请补充更明确的技能或职责要求'}
                    </p>
                  </div>
                </div>

                <section>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">要求匹配</h4>
                  <div className="space-y-2">
                    {analysis.requirementMatches.map((match) => (
                      <div key={match.requirementId} className="rounded-lg border border-gray-200 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-medium text-gray-800">{match.requirementText}</p>
                          <span
                            className={`text-xs rounded-full px-2 py-1 ${
                              match.matchedTargetIds.length ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {match.matchedTargetIds.length ? '已有证据' : '无证据'}
                          </span>
                        </div>
                        {match.matchedTerms.length ? (
                          <p className="text-xs text-gray-500 mt-2">匹配词：{match.matchedTerms.join(', ')}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">将创建的 patches</h4>
                  {analysis.patches.length ? (
                    <div className="space-y-2">
                      {analysis.patches.map((patch) => (
                        <div key={patch.id} className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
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
              <div className="h-full min-h-72 flex items-center justify-center text-sm text-gray-500">
                粘贴 JD 后点击分析。
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-white">
          <div className="text-sm text-gray-500">
            {createdVersionId ? <span className="text-green-700">已创建版本：{createdVersionId}</span> : null}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
            >
              关闭
            </button>
            <button
              onClick={handleCreateVersion}
              disabled={!analysis || !analysis.hasVisibleChanges || isCreating}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              {isCreating ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
              创建 JD 版本
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
