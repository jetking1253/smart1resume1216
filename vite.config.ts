import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createResumeParser, ResumeParserError } from './parsers/resumeParser';
import { convertDocxBufferToPdf } from './server/docxToPdf';

const MAX_JSON_BODY_BYTES = 12 * 1024 * 1024;
const MAX_DOCX_BODY_BYTES = 32 * 1024 * 1024;

class PayloadTooLargeError extends Error {}

const readRequestBody = (request: IncomingMessage) =>
  new Promise<string>((resolve, reject) => {
    let body = '';
    request.on('data', (chunk: Buffer) => {
      body += chunk.toString();
      if (body.length > MAX_JSON_BODY_BYTES) {
        reject(new PayloadTooLargeError('请求内容过大，请换一张更小的图片或粘贴文本。'));
        request.destroy();
      }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });

const readBinaryRequestBody = (request: IncomingMessage) =>
  new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let length = 0;

    request.on('data', (chunk: Buffer) => {
      length += chunk.length;
      if (length > MAX_DOCX_BODY_BYTES) {
        reject(new PayloadTooLargeError('Word 文件过大，无法转换为 PDF。'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });

type MiddlewareRegistrar = {
  use: (
    route: string,
    handler: (request: IncomingMessage, response: ServerResponse) => void | Promise<void>,
  ) => unknown;
};

const sendJsonError = (response: ServerResponse, statusCode: number, error: unknown) => {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify({ error: error instanceof Error ? error.message : '请求失败。' }));
};

const registerApiRoutes = (
  middlewares: MiddlewareRegistrar,
  options: {
    parserMode?: string;
    openAiApiKey?: string;
    openAiModel?: string;
    sofficeBinary?: string;
    fontDirectory: string;
  },
) => {
  middlewares.use('/api/parse-resume', async (request, response) => {
    if (request.method !== 'POST') {
      sendJsonError(response, 405, new Error('Method not allowed'));
      return;
    }

    try {
      const body = JSON.parse(await readRequestBody(request));
      const parser = createResumeParser({
        mode: options.parserMode,
        openAiApiKey: options.openAiApiKey,
        openAiModel: options.openAiModel,
      });
      const result = await parser.parse(body);

      response.statusCode = 200;
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      response.end(JSON.stringify(result));
    } catch (error) {
      const statusCode =
        error instanceof PayloadTooLargeError
          ? 413
          : error instanceof ResumeParserError
            ? error.statusCode
            : 500;
      sendJsonError(response, statusCode, error);
    }
  });

  middlewares.use('/api/convert-docx-to-pdf', async (request, response) => {
    if (request.method !== 'POST') {
      sendJsonError(response, 405, new Error('Method not allowed'));
      return;
    }

    try {
      const docxBytes = await readBinaryRequestBody(request);
      if (docxBytes.length < 4 || docxBytes.subarray(0, 2).toString('latin1') !== 'PK') {
        sendJsonError(response, 400, new Error('请求中没有有效的 DOCX 文件。'));
        return;
      }

      const pdfBytes = await convertDocxBufferToPdf(docxBytes, {
        fontDirectory: options.fontDirectory,
        sofficeBinary: options.sofficeBinary,
      });

      response.statusCode = 200;
      response.setHeader('Content-Type', 'application/pdf');
      response.setHeader('Content-Length', pdfBytes.length);
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Content-Disposition', 'inline; filename="resume.pdf"');
      response.end(pdfBytes);
    } catch (error) {
      sendJsonError(response, error instanceof PayloadTooLargeError ? 413 : 500, error);
    }
  });
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiOptions = {
    parserMode: env.RESUME_PARSER_MODE,
    openAiApiKey: env.OPENAI_API_KEY,
    openAiModel: env.OPENAI_MODEL,
    sofficeBinary: env.LIBREOFFICE_BIN,
    fontDirectory: path.resolve(__dirname, 'public/fonts'),
  };

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      {
        name: 'smartresume-local-api',
        configureServer(server) {
          registerApiRoutes(server.middlewares, apiOptions);
        },
        configurePreviewServer(server) {
          registerApiRoutes(server.middlewares, apiOptions);
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
