import React, { useMemo } from 'react';
import { GitCompare, X } from 'lucide-react';
import type { MasterResume, TailoredResumeVersion } from '../schemas/resumeWorkspace';
import { compareMasterToTailoredVersion } from '../tailoring/versionComparison';

interface VersionCompareModalProps {
  isOpen: boolean;
  masterResume: MasterResume | null;
  tailoredVersion: TailoredResumeVersion | null;
  onClose: () => void;
}

export const VersionCompareModal: React.FC<VersionCompareModalProps> = ({
  isOpen,
  masterResume,
  tailoredVersion,
  onClose,
}) => {
  const comparison = useMemo(() => {
    if (!masterResume || !tailoredVersion) return null;
    return compareMasterToTailoredVersion(masterResume, tailoredVersion);
  }, [masterResume, tailoredVersion]);

  if (!isOpen || !comparison || !tailoredVersion) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[88vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <GitCompare className="text-blue-600" size={20} />
              版本对比
            </h2>
            <p className="text-sm text-gray-500 mt-1">{comparison.jobTitle}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 p-6 border-b border-gray-100 bg-gray-50">
          <div className="rounded-lg bg-white border border-gray-200 px-4 py-3">
            <div className="text-xs text-gray-500">Patches</div>
            <div className="text-lg font-bold text-gray-900">{comparison.patchCount}</div>
          </div>
          <div className="rounded-lg bg-white border border-gray-200 px-4 py-3">
            <div className="text-xs text-gray-500">JD 要求</div>
            <div className="text-lg font-bold text-gray-900">{comparison.requirementCount}</div>
          </div>
          <div className="rounded-lg bg-white border border-gray-200 px-4 py-3">
            <div className="text-xs text-gray-500">变更目标</div>
            <div className="text-lg font-bold text-gray-900">{comparison.changedTargetIds.length}</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-3">
            {comparison.patches.length ? (
              comparison.patches.map((patch) => (
                <div key={patch.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-xs font-semibold uppercase text-blue-600">{patch.operation}</span>
                    <span className="text-xs rounded-full bg-green-50 text-green-700 px-2 py-1">{patch.riskLevel}</span>
                  </div>
                  <p className="text-sm text-gray-900">{patch.originalText}</p>
                  <p className="text-xs text-gray-500 mt-2">{patch.reason}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">这个版本没有 patch。</p>
            )}
          </div>
        </div>

        <div className="flex justify-end px-6 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
