import React from 'react';
import { pdf } from '@react-pdf/renderer';
import { ensureResumePdfFontReady, ResumePdfFontError } from './resumePdfFonts';
import { ResumePDF } from './ResumePDF';
import type { ResumePdfSnapshot } from './resumeViewModel';
import { saveGeneratedFile } from './saveFile';

const PDF_MIME_TYPE = 'application/pdf';

export interface ResumePdfArtifact {
  readonly blob: Blob;
  readonly snapshot: ResumePdfSnapshot;
  readonly generatedAt: string;
}

export const pdfFileName = (fileName: string) =>
  fileName
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.docx?$/i, '.pdf')
    .replace(/\.pdf$/i, '.pdf');

const assertValidPdf = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const header = new TextDecoder('latin1').decode(bytes.slice(0, 4));
  if (header !== '%PDF' || bytes.byteLength < 1000) {
    throw new Error('React PDF 没有生成有效的非空 PDF 文件。');
  }
  return blob.type === PDF_MIME_TYPE ? blob : new Blob([bytes], { type: PDF_MIME_TYPE });
};

export const createResumePdfArtifact = async (snapshot: ResumePdfSnapshot): Promise<ResumePdfArtifact> => {
  try {
    await ensureResumePdfFontReady();
    const document = React.createElement(ResumePDF, { viewModel: snapshot.viewModel });
    const blob = await assertValidPdf(
      await pdf(document as unknown as Parameters<typeof pdf>[0]).toBlob(),
    );
    return Object.freeze({
      blob,
      snapshot,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof ResumePdfFontError) throw error;
    const message = error instanceof Error ? error.message : '未知错误';
    if (/font|glyph|ttf|unitsPerEm/i.test(message)) {
      throw new ResumePdfFontError('font-load-failed', `PDF 字体渲染失败：${message}`, { cause: error });
    }
    throw new Error(`React PDF 生成失败：${message}`, { cause: error });
  }
};

export const createResumePdfBlob = async (snapshot: ResumePdfSnapshot) =>
  (await createResumePdfArtifact(snapshot)).blob;

export const isResumePdfArtifactCurrent = (
  artifact: ResumePdfArtifact | null,
  snapshot: ResumePdfSnapshot,
) => artifact?.snapshot.contentHash === snapshot.contentHash;

export const countPdfPages = async (blob: Blob) => {
  const source = new TextDecoder('latin1').decode(await blob.arrayBuffer());
  const pages = source.match(/\/Type\s*\/Page\b/g)?.length || 0;
  return Math.max(1, pages);
};

export const saveResumePdfBlob = async (blob: Blob, fileName: string) => {
  await saveGeneratedFile({
    fileName: pdfFileName(fileName),
    mimeType: PDF_MIME_TYPE,
    extensions: ['.pdf'],
    description: 'PDF document',
    generateBlob: async () => blob,
  });
};

export const saveResumePdfArtifact = async (artifact: ResumePdfArtifact, fileName: string) => {
  await saveResumePdfBlob(artifact.blob, fileName);
};
