import React from 'react';
import { ArrowRight, FileText, MessagesSquare, Target, Wand2 } from 'lucide-react';
import type { ResumeWorkspaceV1, TailoredResumeVersion } from '../schemas/resumeWorkspace';
import type { ResumeData } from '../types';

type WorkflowMode = 'optimization' | 'interview';

interface WorkflowContextPageProps {
  mode: WorkflowMode;
  resumeData: ResumeData;
  workspace: ResumeWorkspaceV1 | null;
  selectedVersionId: string;
  onSelectVersion: (versionId: string) => void;
  onOpenJdAnalysis: () => void;
}

const pageCopy = {
  optimization: {
    page: 'resume-optimization',
    title: '简历优化',
    icon: Wand2,
    sourceLabel: 'Master Resume',
    actionLabel: '生成 JD 定制版',
  },
  interview: {
    page: 'interview-prep',
    title: '模拟面试',
    icon: MessagesSquare,
    sourceLabel: '最终版简历',
    actionLabel: '生成面试攻略',
  },
} as const;

const getVersionLabel = (version: TailoredResumeVersion) =>
  version.jobSnapshot?.title || version.id;

export const WorkflowContextPage: React.FC<WorkflowContextPageProps> = ({
  mode,
  resumeData,
  workspace,
  selectedVersionId,
  onSelectVersion,
  onOpenJdAnalysis,
}) => {
  const copy = pageCopy[mode];
  const Icon = copy.icon;
  const tailoredVersions = workspace?.tailoredVersions || [];
  const selectedVersion =
    tailoredVersions.find((version) => version.id === selectedVersionId) || null;

  return (
    <div data-page={copy.page} className="h-full overflow-y-auto bg-slate-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <Icon className="text-blue-600" size={22} />
            {copy.title}
          </h1>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
            AI 待接入
          </span>
        </div>

        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm" aria-label={`${copy.title}上下文`}>
          <div className="grid grid-cols-1 border-b border-gray-200 lg:grid-cols-2">
            <div className="p-5 md:p-6 lg:border-r lg:border-gray-200">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-800">
                <FileText size={17} className="text-blue-600" />
                {copy.sourceLabel}
              </div>
              <dl className="grid grid-cols-[110px_1fr] gap-x-4 gap-y-3 text-sm">
                <dt className="text-gray-500">姓名</dt>
                <dd className="font-medium text-gray-900">{resumeData.personal.fullName || '未填写'}</dd>
                <dt className="text-gray-500">目标岗位</dt>
                <dd className="font-medium text-gray-900">{resumeData.personal.jobTitle || '未填写'}</dd>
                <dt className="text-gray-500">工作经历</dt>
                <dd className="font-medium text-gray-900">{resumeData.experience.length}</dd>
                <dt className="text-gray-500">项目经历</dt>
                <dd className="font-medium text-gray-900">{resumeData.projects.length}</dd>
              </dl>
            </div>

            <div className="border-t border-gray-200 p-5 md:p-6 lg:border-t-0">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-800" htmlFor={`${mode}-version`}>
                <Target size={17} className="text-blue-600" />
                JD 版本
              </label>
              <select
                id={`${mode}-version`}
                value={selectedVersion?.id || ''}
                onChange={(event) => onSelectVersion(event.target.value)}
                className="w-full rounded-md border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">选择 JD 版本</option>
                {tailoredVersions.map((version) => (
                  <option key={version.id} value={version.id}>
                    {getVersionLabel(version)}
                  </option>
                ))}
              </select>

              {selectedVersion?.jobSnapshot ? (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-900">{selectedVersion.jobSnapshot.title || '未命名 JD'}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {selectedVersion.jobSnapshot.requirements.length} 条要求 · {selectedVersion.patches.length} 个 patch
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenJdAnalysis}
                  className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
                >
                  创建 JD 版本
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end bg-gray-50 px-5 py-4 md:px-6">
            <button
              type="button"
              disabled
              title="AI 服务将在下一阶段接入"
              className="flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white opacity-50"
            >
              <Icon size={16} />
              {copy.actionLabel}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
