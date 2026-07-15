import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import ExactPDFPreviewPane from './ExactPDFPreviewPane';
import type { ResumePdfArtifact } from './downloadPdf';

interface PDFPrintPreviewModalProps {
  fileName: string;
  artifact: ResumePdfArtifact;
  onClose: () => void;
}

const PDFPrintPreviewModal: React.FC<PDFPrintPreviewModalProps> = ({ fileName, artifact, onClose }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [pdfUrl] = useState(() => URL.createObjectURL(artifact.blob));
  const [downloading, setDownloading] = useState(false);
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    return () => URL.revokeObjectURL(pdfUrl);
  }, [pdfUrl]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { saveResumePdfArtifact } = await import('./downloadPdf');
      await saveResumePdfArtifact(artifact, fileName);
    } catch (downloadError) {
      if (!(downloadError instanceof DOMException && downloadError.name === 'AbortError')) {
        alert(`PDF 保存失败：${downloadError instanceof Error ? downloadError.message : '未知错误'}`);
      }
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    iframeRef.current?.contentWindow?.focus();
    iframeRef.current?.contentWindow?.print();
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-950/75 p-3 md:p-6" role="dialog" aria-modal="true" aria-label="最终 PDF">
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-md bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">最终 PDF</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              当前显示、下载和打印使用同一文件{pageCount ? ` · ${pageCount} 页` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="关闭最终 PDF" aria-label="关闭最终 PDF">
            <X size={19} />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 bg-slate-700">
          <ExactPDFPreviewPane artifact={artifact} onPageCountChange={setPageCount} />
          {pdfUrl ? (
            <iframe
              ref={iframeRef}
              src={pdfUrl}
              title="PDF 打印目标"
              className="pointer-events-none absolute h-px w-px opacity-0"
              aria-hidden="true"
            />
          ) : null}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3">
          <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            取消
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
          >
            <Download size={16} />
            {downloading ? '保存中...' : '下载 PDF'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!pdfUrl}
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

export default PDFPrintPreviewModal;
