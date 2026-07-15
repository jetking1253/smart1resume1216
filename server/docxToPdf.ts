import { constants as fsConstants } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

interface ConvertDocxToPdfOptions {
  fontDirectory: string;
  sofficeBinary?: string;
  timeoutMs?: number;
}

const absoluteSofficeCandidates = [
  '/Applications/LibreOffice.app/Contents/MacOS/soffice',
  '/Applications/LibreOfficeDev.app/Contents/MacOS/soffice',
];

const xmlEscape = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const createFontConfig = (fontDirectory: string, cacheDirectory: string) => `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>${xmlEscape(fontDirectory)}</dir>
  <cachedir>${xmlEscape(cacheDirectory)}</cachedir>
  <config>
    <rescan>
      <int>0</int>
    </rescan>
  </config>
</fontconfig>
`;

const resolveSofficeBinary = async (configuredBinary?: string) => {
  if (configuredBinary) return configuredBinary;
  if (process.env.LIBREOFFICE_BIN) return process.env.LIBREOFFICE_BIN;

  for (const candidate of absoluteSofficeCandidates) {
    try {
      await access(candidate, fsConstants.X_OK);
      return candidate;
    } catch {
      // Continue to the next known installation path.
    }
  }

  return 'soffice';
};

const runLibreOffice = (
  binary: string,
  inputPath: string,
  outputDirectory: string,
  profileDirectory: string,
  fontConfigPath: string,
  timeoutMs: number,
) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(
      binary,
      [
        `-env:UserInstallation=${pathToFileURL(profileDirectory).href}`,
        '--headless',
        '--convert-to',
        'pdf:writer_pdf_Export',
        '--outdir',
        outputDirectory,
        inputPath,
      ],
      {
        env: {
          ...process.env,
          FONTCONFIG_FILE: fontConfigPath,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );

    let output = '';
    child.stdout.on('data', (chunk: Buffer) => {
      output = `${output}${chunk.toString()}`.slice(-8_000);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      output = `${output}${chunk.toString()}`.slice(-8_000);
    });

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('Word 转 PDF 超时，请缩短简历后重试。'));
    }, timeoutMs);

    child.on('error', (error) => {
      clearTimeout(timer);
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        reject(new Error('未找到 LibreOffice。请安装 LibreOffice，或设置 LIBREOFFICE_BIN。'));
        return;
      }
      reject(error);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Word 转 PDF 失败${output.trim() ? `：${output.trim()}` : `（退出码 ${code ?? 'unknown'}）`}`));
    });
  });

export const convertDocxBufferToPdf = async (
  docxBytes: Uint8Array,
  { fontDirectory, sofficeBinary, timeoutMs = 45_000 }: ConvertDocxToPdfOptions,
) => {
  const workDirectory = await mkdtemp(path.join(tmpdir(), 'smartresume-pdf-'));
  const profileDirectory = path.join(workDirectory, 'profile');
  const fontCacheDirectory = path.join(workDirectory, 'font-cache');
  const fontConfigPath = path.join(workDirectory, 'fonts.conf');
  const inputPath = path.join(workDirectory, 'resume.docx');
  const outputPath = path.join(workDirectory, 'resume.pdf');

  try {
    await Promise.all([
      mkdir(profileDirectory, { recursive: true }),
      mkdir(fontCacheDirectory, { recursive: true }),
    ]);
    await Promise.all([
      writeFile(inputPath, docxBytes),
      writeFile(fontConfigPath, createFontConfig(fontDirectory, fontCacheDirectory), 'utf8'),
    ]);

    const binary = await resolveSofficeBinary(sofficeBinary);
    await runLibreOffice(
      binary,
      inputPath,
      workDirectory,
      profileDirectory,
      fontConfigPath,
      timeoutMs,
    );

    const pdfBytes = await readFile(outputPath);
    if (pdfBytes.length < 4 || pdfBytes.subarray(0, 4).toString('latin1') !== '%PDF') {
      throw new Error('Word 转 PDF 未生成有效的 PDF 文件。');
    }
    return pdfBytes;
  } finally {
    await rm(workDirectory, { recursive: true, force: true });
  }
};
