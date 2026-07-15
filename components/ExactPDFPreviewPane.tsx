import React, { useEffect, useRef, useState } from 'react';
import { FileWarning, Loader2 } from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { ResumePdfArtifact } from './downloadPdf';
import type { ResumePdfSnapshot } from './resumeViewModel';

export type PDFPreviewSyncState = 'stale' | 'rendering' | 'ready' | 'error';

interface ExactPDFPreviewPaneProps {
  snapshot?: ResumePdfSnapshot;
  artifact?: ResumePdfArtifact;
  onPageCountChange?: (pageCount: number) => void;
  onArtifactChange?: (artifact: ResumePdfArtifact) => void;
  onSyncStateChange?: (state: PDFPreviewSyncState) => void;
}

const A4_PREVIEW_WIDTH = 794;

const ExactPDFPreviewPane: React.FC<ExactPDFPreviewPaneProps> = ({
  snapshot,
  artifact,
  onPageCountChange,
  onArtifactChange,
  onSyncStateChange,
}) => {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [renderedHash, setRenderedHash] = useState('');
  const generationRef = useRef(0);

  useEffect(() => {
    if (!artifact && !snapshot) return;

    const generation = generationRef.current + 1;
    generationRef.current = generation;
    let active = true;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let pdfDocument: PDFDocumentProxy | null = null;
    const renderTasks: RenderTask[] = [];

    if (!artifact) onSyncStateChange?.('stale');

    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError('');
        onSyncStateChange?.('rendering');

        try {
          const [pdfJs, workerModule] = await Promise.all([
            import('pdfjs-dist'),
            import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
          ]);
          pdfJs.GlobalWorkerOptions.workerSrc = workerModule.default;

          let sourceArtifact = artifact;
          if (!sourceArtifact) {
            if (!snapshot) throw new Error('缺少生成 PDF 所需的不可变快照。');
            const { createResumePdfArtifact } = await import('./downloadPdf');
            sourceArtifact = await createResumePdfArtifact(snapshot);
          }
          if (!active || generationRef.current !== generation) return;

          loadingTask = pdfJs.getDocument({ data: new Uint8Array(await sourceArtifact.blob.arrayBuffer()) });
          pdfDocument = await loadingTask.promise;
          if (!active || generationRef.current !== generation) return;

          const container = pagesRef.current;
          if (!container) return;
          const stagedPages: HTMLCanvasElement[] = [];
          const pixelRatio = Math.min(2, window.devicePixelRatio || 1);

          for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
            if (!active || generationRef.current !== generation) return;

            const page = await pdfDocument.getPage(pageNumber);
            const baseViewport = page.getViewport({ scale: 1 });
            const displayScale = A4_PREVIEW_WIDTH / baseViewport.width;
            const renderViewport = page.getViewport({ scale: displayScale * pixelRatio });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(renderViewport.width);
            canvas.height = Math.ceil(renderViewport.height);
            canvas.style.width = `${A4_PREVIEW_WIDTH}px`;
            canvas.style.maxWidth = '100%';
            canvas.style.height = 'auto';
            canvas.className = 'block bg-white shadow-xl';
            canvas.setAttribute('aria-label', `最终 PDF 第 ${pageNumber} 页`);

            const renderTask = page.render({ canvas, viewport: renderViewport });
            renderTasks.push(renderTask);
            await renderTask.promise;
            stagedPages.push(canvas);
          }

          if (!active || generationRef.current !== generation) return;
          container.replaceChildren(...stagedPages);
          setRenderedHash(sourceArtifact.snapshot.contentHash);
          onPageCountChange?.(pdfDocument.numPages);
          onArtifactChange?.(sourceArtifact);
          onSyncStateChange?.('ready');
        } catch (previewError) {
          if (
            active &&
            generationRef.current === generation &&
            (previewError as { name?: string }).name !== 'RenderingCancelledException'
          ) {
            const message = previewError instanceof Error ? previewError.message : 'PDF 生成失败';
            setError(message);
            onSyncStateChange?.('error');
          }
        } finally {
          if (active && generationRef.current === generation) setLoading(false);
        }
      },
      artifact ? 0 : 450,
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
      renderTasks.forEach((task) => task.cancel());
      void pdfDocument?.destroy();
      void loadingTask?.destroy();
    };
  }, [artifact, onArtifactChange, onPageCountChange, onSyncStateChange, snapshot]);

  return (
    <div
      className="relative h-full w-full bg-slate-700"
      data-exact-pdf-preview
      data-preview-snapshot-hash={renderedHash}
    >
      <div ref={pagesRef} className="flex h-full w-full flex-col items-center gap-4 overflow-auto p-4" />

      {loading ? (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-700/90 text-sm text-white">
          <Loader2 size={18} className="animate-spin" />
          {artifact ? '正在显示最终 PDF...' : '预览正在同步...'}
        </div>
      ) : null}

      {error ? (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-800 px-6 text-center text-sm text-red-200">
          <FileWarning size={18} />
          最终 PDF 生成失败：{error}
        </div>
      ) : null}
    </div>
  );
};

export default ExactPDFPreviewPane;
