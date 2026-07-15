import React, { useState } from 'react';
import { FileText, Loader2, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import type { ResumeData } from '../types';

interface ImportPageProps {
  onImport: (data: ResumeData) => void;
}

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ImportPage: React.FC<ImportPageProps> = ({ onImport }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');
  const [resumeText, setResumeText] = useState('');
  const [textFileName, setTextFileName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const t = TRANSLATIONS.zh.importModal;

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

  const clearInput = () => {
    setResumeText('');
    setTextFileName('');
    setImageFile(null);
    setError('');
  };
  const isAnalyzeDisabled = isLoading || (activeTab === 'text' ? !resumeText.trim() : !imageFile);

  return (
    <div data-page="smart-import" className="h-full overflow-y-auto bg-slate-100">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <Sparkles className="text-blue-600" size={22} />
              {t.title}
            </h1>
            <p className="mt-1 text-sm text-gray-500">导入到 Master Resume</p>
          </div>
          <button
            type="button"
            onClick={clearInput}
            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-200 hover:text-gray-800"
            title="清空输入"
            aria-label="清空输入"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm" aria-label="简历导入">
          <div className="flex border-b border-gray-200 bg-gray-50 p-1">
            <button
              type="button"
              className={`flex-1 rounded-md py-2.5 text-sm font-medium transition ${
                activeTab === 'text' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
              onClick={() => setActiveTab('text')}
            >
              {t.pasteText}
            </button>
            <button
              type="button"
              className={`flex-1 rounded-md py-2.5 text-sm font-medium transition ${
                activeTab === 'image' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
              onClick={() => setActiveTab('image')}
            >
              {t.uploadImage}
            </button>
          </div>

          <div className="p-4 md:p-6">
            {activeTab === 'text' ? (
              <div>
                <textarea
                  value={resumeText}
                  onChange={(event) => {
                    setResumeText(event.target.value);
                    setTextFileName('');
                  }}
                  className="h-[min(52vh,520px)] min-h-72 w-full resize-y rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  placeholder={t.textPlaceholder}
                />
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
                  <FileText className="text-gray-400" size={20} />
                </label>
              </div>
            ) : (
              <label className="flex h-[min(52vh,520px)] min-h-72 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 transition-colors hover:border-blue-300 hover:bg-blue-50">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => setImageFile(event.target.files?.[0] || null)}
                />
                <Upload className="mb-3 text-gray-400" size={34} />
                <p className="text-sm font-medium text-gray-600">
                  {imageFile ? imageFile.name : t.uploadPrimary}
                </p>
                <p className="mt-1 text-xs text-gray-400">{t.uploadSecondary}</p>
              </label>
            )}

            {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p> : null}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzeDisabled}
                className="flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                {isLoading ? t.analyzing : activeTab === 'text' ? t.analyzeText : t.analyzeImage}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
