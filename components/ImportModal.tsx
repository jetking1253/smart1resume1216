import React, { useState } from 'react';
import { X, Upload, Sparkles, Loader2 } from 'lucide-react';
import { ResumeData } from '../types';
import { TRANSLATIONS } from '../constants';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: ResumeData) => void;
}

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');
  const [resumeText, setResumeText] = useState('');
  const [textFileName, setTextFileName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const t = TRANSLATIONS.zh.importModal;

  if (!isOpen) return null;

  const handleAnalyze = async () => {
    setError('');
    setIsLoading(true);

    try {
      const payload: { text?: string; imageDataUrl?: string } = {};

      if (activeTab === 'text') {
        const text = resumeText.trim();
        if (!text) {
          setError('请先粘贴简历文本。');
          return;
        }
        payload.text = text;
      } else {
        if (!imageFile) {
          setError('请先上传简历图片。');
          return;
        }
        payload.imageDataUrl = await fileToDataUrl(imageFile);
      }

      const response = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.error || '解析失败，请稍后重试。');
      }

      onImport(result.resumeData);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析失败，请稍后重试。');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextFileChange = async (file: File | undefined) => {
    setError('');
    if (!file) return;

    const isSupported =
      file.type === 'text/plain' ||
      file.type === 'text/markdown' ||
      file.name.toLowerCase().endsWith('.txt') ||
      file.name.toLowerCase().endsWith('.md');

    if (!isSupported) {
      setError('请上传 .md 或 .txt 文本简历。');
      return;
    }

    if (file.size > 1024 * 1024) {
      setError('文本简历文件不能超过 1MB。');
      return;
    }

    try {
      const text = await file.text();
      setResumeText(text);
      setTextFileName(file.name);
      setActiveTab('text');
    } catch {
      setError('读取文件失败，请改为复制粘贴文本。');
    }
  };

  const isAnalyzeDisabled =
    isLoading || (activeTab === 'text' ? !resumeText.trim() : !imageFile);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800">
            <Sparkles className="text-blue-600" size={20} />
            {t.title}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button 
            className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'text' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('text')}
          >
            {t.pasteText}
          </button>
          <button 
            className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'image' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('image')}
          >
            {t.uploadImage}
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'text' ? (
            <>
              <textarea
                value={resumeText}
                onChange={(event) => {
                  setResumeText(event.target.value);
                  setTextFileName('');
                }}
                className="w-full h-40 p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none text-sm text-gray-700 bg-gray-50"
                placeholder={t.textPlaceholder}
              ></textarea>
              <label className="mt-3 flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 transition hover:border-blue-300 hover:bg-blue-50">
                <input
                  type="file"
                  accept=".md,.txt,text/plain,text/markdown"
                  className="hidden"
                  onChange={(event) => void handleTextFileChange(event.target.files?.[0])}
                />
                <span>
                  <span className="block text-sm font-medium text-gray-600">
                    {textFileName || t.textFilePrimary}
                  </span>
                  <span className="block text-xs text-gray-400">{t.textFileSecondary}</span>
                </span>
                <Upload className="text-gray-400" size={20} />
              </label>
            </>
          ) : (
            <label className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center bg-gray-50 hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer group">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => setImageFile(event.target.files?.[0] || null)}
              />
              <Upload className="text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" size={32} />
              <p className="text-sm text-gray-500 font-medium group-hover:text-blue-600">
                {imageFile ? imageFile.name : t.uploadPrimary}
              </p>
              <p className="text-xs text-gray-400 mt-1">{t.uploadSecondary}</p>
            </label>
          )}

          {error && (
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
            >
              {t.cancel}
            </button>
            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzeDisabled}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-lg shadow-blue-600/20 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed transition"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  {t.analyzing}
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {activeTab === 'text' ? t.analyzeText : t.analyzeImage}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
