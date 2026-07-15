import { RESUME_FONT_OPTIONS } from '../constants';

export const RESUME_PDF_FONT_FAMILY = 'SmartResumeEmbeddedCJK';
export const RESUME_PDF_FONT_DISPLAY_NAME = 'Noto Sans SC (embedded)';
export const RESUME_PDF_FONT_ASSET_ID = 'noto-sans-sc-ofl-embedded-v1';

export class ResumePdfFontError extends Error {
  readonly code: 'unsupported-font' | 'font-load-failed';

  constructor(code: ResumePdfFontError['code'], message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ResumePdfFontError';
    this.code = code;
  }
}

export interface ResumePdfFontDescriptor {
  readonly family: typeof RESUME_PDF_FONT_FAMILY;
  readonly displayName: typeof RESUME_PDF_FONT_DISPLAY_NAME;
  readonly assetId: typeof RESUME_PDF_FONT_ASSET_ID;
  readonly requestedFamily: string;
  readonly requestedLabel: string;
  readonly notice: string;
}

export const resolveResumePdfFont = (requestedFamily: string): ResumePdfFontDescriptor => {
  const requested = RESUME_FONT_OPTIONS.find((option) => option.value === requestedFamily);
  if (!requested) {
    throw new ResumePdfFontError(
      'unsupported-font',
      `PDF 不支持字体设置“${requestedFamily}”。请选择字体列表中的选项。`,
    );
  }

  return Object.freeze({
    family: RESUME_PDF_FONT_FAMILY,
    displayName: RESUME_PDF_FONT_DISPLAY_NAME,
    assetId: RESUME_PDF_FONT_ASSET_ID,
    requestedFamily,
    requestedLabel: requested.label,
    notice: `PDF 使用内嵌字体 ${RESUME_PDF_FONT_DISPLAY_NAME}。所选“${requested.label}”是系统字体，当前不能可靠嵌入 PDF，因此不会静默使用操作系统字体。`,
  });
};
