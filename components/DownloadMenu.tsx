import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import PDFPrintPreviewModal from './PDFPrintPreviewModal';
import type { ResumePdfArtifact } from './downloadPdf';

interface DownloadMenuProps {
  fileName: string;
  artifact: ResumePdfArtifact | null;
  previewStale: boolean;
}

interface ExportSelection {
  readonly artifact: ResumePdfArtifact;
  readonly fileName: string;
}

const DownloadMenu: React.FC<DownloadMenuProps> = ({ fileName, artifact, previewStale }) => {
  const [exportSelection, setExportSelection] = useState<ExportSelection | null>(null);
  const exportReady = artifact !== null && !previewStale;

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (artifact && !previewStale) setExportSelection(Object.freeze({ artifact, fileName }));
        }}
        disabled={!exportReady}
        className="flex items-center gap-2 px-3 md:px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-md shadow-blue-600/20 transition disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-blue-600"
        title={exportReady ? '打开当前预览对应的最终 PDF' : '等待预览同步后才能导出'}
      >
        {exportReady ? <Download size={16} /> : <Loader2 size={16} className="animate-spin" />}
        <span className="hidden md:inline">{exportReady ? '最终 PDF' : '等待同步...'}</span>
      </button>

      {exportSelection ? (
        <PDFPrintPreviewModal
          fileName={exportSelection.fileName}
          artifact={exportSelection.artifact}
          onClose={() => setExportSelection(null)}
        />
      ) : null}
    </div>
  );
};

export default DownloadMenu;
