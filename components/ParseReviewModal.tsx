import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Editor } from './Editor';
import type { ResumeData } from '../types';

interface ParseReviewModalProps {
  currentData: ResumeData;
  draftData: ResumeData;
  onCancel: () => void;
  onConfirm: (data: ResumeData) => void;
}

const countFilled = (values: Array<string | null | undefined>) =>
  values.filter((value) => Boolean(value && value.trim())).length;

const getResumeStats = (data: ResumeData) => [
  { label: '个人信息', value: `${countFilled([
    data.personal.fullName,
    data.personal.jobTitle,
    data.personal.email,
    data.personal.phone,
    data.personal.location,
  ])}/5` },
  { label: '工作', value: String(data.experience.length) },
  { label: '项目', value: String(data.projects.length) },
  { label: '教育', value: String(data.education.length) },
  { label: '技能', value: String(data.skills.length) },
];

export const ParseReviewModal: React.FC<ParseReviewModalProps> = ({
  currentData,
  draftData,
  onCancel,
  onConfirm,
}) => {
  const [editableDraft, setEditableDraft] = useState<ResumeData>(() => draftData);

  const currentStats = getResumeStats(currentData);
  const draftStats = getResumeStats(editableDraft);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[92vh] overflow-hidden flex flex-col">
        <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">确认解析结果</h2>
            <p className="text-sm text-gray-500 mt-1">确认后会保存为 Master Resume</p>
          </div>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition">
            <X size={20} />
          </button>
        </div>

        <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-2 border-b border-gray-100">
          <div className="px-6 py-4 bg-gray-50 border-r border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">当前 Master Resume</h3>
            <div className="grid grid-cols-5 gap-2">
              {currentStats.map((stat) => (
                <div key={stat.label} className="rounded-md bg-white border border-gray-200 px-3 py-2">
                  <div className="text-xs text-gray-500">{stat.label}</div>
                  <div className="text-sm font-semibold text-gray-900">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="px-6 py-4 bg-blue-50">
            <h3 className="text-sm font-semibold text-blue-800 mb-3">待确认解析结果</h3>
            <div className="grid grid-cols-5 gap-2">
              {draftStats.map((stat) => (
                <div key={stat.label} className="rounded-md bg-white border border-blue-100 px-3 py-2">
                  <div className="text-xs text-blue-500">{stat.label}</div>
                  <div className="text-sm font-semibold text-blue-900">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-white custom-scrollbar">
          <Editor data={editableDraft} setData={setEditableDraft} scrollMode="parent" />
        </div>

        <div className="flex-shrink-0 flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-white">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
          >
            取消
          </button>
          <button
            onClick={() => onConfirm(editableDraft)}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition"
          >
            <Check size={16} />
            确认并保存
          </button>
        </div>
      </div>
    </div>
  );
};
