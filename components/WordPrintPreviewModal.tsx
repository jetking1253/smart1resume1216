import React, { useEffect, useRef, useState } from 'react';
import { Download, FileWarning, Loader2, Printer, X } from 'lucide-react';
import type { ResumeData, ResumeLayoutSettings } from '../types';

interface WordPrintPreviewModalProps {
  data: ResumeData;
  fileName: string;
  layout: ResumeLayoutSettings;
  onClose: () => void;
}

const WordPrintPreviewModal: React.FC<WordPrintPreviewModalProps> = ({ data, fileName, layout, onClose }) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const [wordBlob, setWordBlob] = useState<Blob | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const generatePreview = async () => {
      setLoading(true);
      setError('');
      try {
        const [{ createWordDocumentBlob }, { renderAsync }] = await Promise.all([
          import('./downloadWord'),
          import('docx-preview'),
        ]);
        const generatedBlob = await createWordDocumentBlob(data, layout);
        const container = previewRef.current;
        if (!active || !container) return;

        container.replaceChildren();
        await renderAsync(generatedBlob, container, container, {
          inWrapper: true,
          hideWrapperOnPrint: false,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
          experimental: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
          useBase64URL: true,
        });
        if (!active) return;

        setWordBlob(generatedBlob);
        setPageCount(Math.max(1, container.querySelectorAll('section.docx').length));
      } catch (previewError) {
        if (active) setError(previewError instanceof Error ? previewError.message : 'Word 预览生成失败');
      } finally {
        if (active) setLoading(false);
      }
    };

    void generatePreview();
    return () => {
      active = false;
    };
  }, [data, layout]);

  useEffect(() => {
    document.documentElement.classList.add('word-preview-active');
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.documentElement.classList.remove('word-preview-active');
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleDownload = async () => {
    if (!wordBlob) return;
    setDownloading(true);
    try {
      const { saveWordDocumentBlob } = await import('./downloadWord');
      await saveWordDocumentBlob(wordBlob, fileName);
    } catch (downloadError) {
      if (!(downloadError instanceof DOMException && downloadError.name === 'AbortError')) {
        alert(`Word 保存失败：${downloadError instanceof Error ? downloadError.message : '未知错误'}`);
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="word-preview-modal fixed inset-0 z-[100] flex flex-col bg-slate-950/75 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Word 浏览器预览"
    >
      <div className="word-preview-shell mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-md bg-white shadow-2xl">
        <header className="word-preview-chrome flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Word 浏览器预览</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {pageCount ? `实际 DOCX 内容 · ${pageCount} 页参考` : '正在读取实际生成的 DOCX'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            title="关闭预览"
            aria-label="关闭预览"
          >
            <X size={19} />
          </button>
        </header>

        <div className="word-preview-scroll relative min-h-0 flex-1 overflow-auto bg-slate-200">
          <div ref={previewRef} className="word-preview-print-area min-h-full" />

          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-700/90 text-sm text-white">
              <Loader2 size={18} className="animate-spin" />
              正在生成 Word 预览...
            </div>
          ) : null}

          {error ? (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-800 px-6 text-center text-sm text-red-200">
              <FileWarning size={18} />
              Word 预览生成失败：{error}
            </div>
          ) : null}
        </div>

        <footer className="word-preview-chrome flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3">
          <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            取消
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!wordBlob || downloading}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
          >
            <Download size={16} />
            {downloading ? '保存中...' : '下载 Word'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!wordBlob}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-50"
          >
            <Printer size={16} />
            打印
          </button>
        </footer>
      </div>
    </div>
  );
};

export default WordPrintPreviewModal;
