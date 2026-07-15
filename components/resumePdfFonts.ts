import { Font } from '@react-pdf/renderer';
import {
  RESUME_PDF_FONT_FAMILY,
  ResumePdfFontError,
} from './resumePdfFontConfig';

export * from './resumePdfFontConfig';

const browserFontSource = '/fonts/NotoSansSC-Regular.woff';
const maybeProcess = (globalThis as typeof globalThis & { process?: { cwd?: () => string } }).process;
const fontSource =
  typeof window === 'undefined' && maybeProcess?.cwd
    ? `${maybeProcess.cwd()}/public/fonts/NotoSansSC-Regular.woff`
    : browserFontSource;

type FontRegistryGlobal = typeof globalThis & {
  __smartResumePdfFontRegistered?: boolean;
  __smartResumePdfFontReady?: Promise<void>;
};

export const registerResumePdfFonts = () => {
  const registry = globalThis as FontRegistryGlobal;
  if (!registry.__smartResumePdfFontRegistered) {
    Font.register({
      family: RESUME_PDF_FONT_FAMILY,
      src: fontSource,
    });
    registry.__smartResumePdfFontRegistered = true;
  }
  Font.registerHyphenationCallback((word) => [word]);
};

const isSupportedFont = (bytes: Uint8Array) => {
  if (bytes.byteLength < 4) return false;
  const signature = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  return (
    (bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00) ||
    signature === 'OTTO' ||
    signature === 'true' ||
    signature === 'typ1' ||
    signature === 'wOFF'
  );
};

export const ensureResumePdfFontReady = async () => {
  registerResumePdfFonts();
  if (typeof window === 'undefined') return;

  const registry = globalThis as FontRegistryGlobal;
  registry.__smartResumePdfFontReady ??= (async () => {
    let response: Response;
    try {
      response = await fetch(browserFontSource, { cache: 'force-cache' });
    } catch (error) {
      throw new ResumePdfFontError(
        'font-load-failed',
        `PDF 字体加载失败：无法读取 ${browserFontSource}。`,
        { cause: error },
      );
    }

    if (!response.ok) {
      throw new ResumePdfFontError(
        'font-load-failed',
        `PDF 字体加载失败：${browserFontSource} 返回 HTTP ${response.status}。`,
      );
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!isSupportedFont(bytes)) {
      throw new ResumePdfFontError('font-load-failed', 'PDF 字体文件格式无效或已损坏。');
    }
  })();

  try {
    await registry.__smartResumePdfFontReady;
  } catch (error) {
    registry.__smartResumePdfFontReady = undefined;
    throw error;
  }
};

registerResumePdfFonts();
