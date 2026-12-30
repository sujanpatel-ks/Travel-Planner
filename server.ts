import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { GEMINI_MODEL, formatGeminiError, getGeminiClient, withRetry } from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB hard cap
const INLINE_LIMIT_BYTES = 12 * 1024 * 1024; // Use Files API above 12 MB
const MAX_QUESTION_LENGTH = 2000;
const MAX_HISTORY_TURNS = 10;

// Strict extension -> canonical MIME type allowlist
const ALLOWED_MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const ALLOWED_MIME_SET = new Set(Object.values(ALLOWED_MIME_BY_EXT));

// Lightweight magic-bytes validation to block spoofed files
function hasValidFileSignature(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  if (ext === '.pdf') {
    // Allow optional leading whitespace/BOM before %PDF-
    const header = buffer.subarray(0, 64).toString('latin1');
    return header.includes('%PDF-');
  }
  // DOCX, XLSX, PPTX are OOXML ZIP containers starting with PK\x03\x04 (or empty/spanned PK signature)
  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];
  return (
    b0 === 0x50 &&
    b1 === 0x4b &&
    ((b2 === 0x03 && b3 === 0x04) || (b2 === 0x05 && b3 === 0x06) || (b2 === 0x07 && b3 === 0x08))
  );
}

function sanitizeDisplayFilename(name: string): string {
  const base = path.basename(name || 'document');
  return base.replace(/[\x00-\x1f\x7f<>:"/\\|?*]+/g, '_').slice(0, 140) || 'document';
}

interface FileValidationResult {
  ok: boolean;
  mimeType?: string;
  safeName?: string;
  ext?: string;
  message?: string;
}

function validateUploadedFile(file: Express.Multer.File | undefined): FileValidationResult {
  if (!file) {
    return { ok: false, message: 'Please attach a document file to analyze.' };
  }
  if (file.size === 0) {
    return { ok: false, message: 'The uploaded file is empty.' };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, message: 'File exceeds the 25 MB maximum upload limit.' };
  }

  const safeName = sanitizeDisplayFilename(file.originalname);
  const ext = path.extname(safeName).toLowerCase();
  const expectedMime = ALLOWED_MIME_BY_EXT[ext];

  if (!expectedMime) {
    return {
      ok: false,
      message: 'Unsupported file type. Please upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file.',
    };
  }

  // Reject blatantly mismatched non-generic client MIME types
  if (
    file.mimetype &&
    file.mimetype !== 'application/octet-stream' &&
    file.mimetype !== expectedMime &&
    !ALLOWED_MIME_SET.has(file.mimetype)
  ) {
    return {
      ok: false,
      message: 'File MIME type does not match its extension. Please upload a valid document.',
    };
  }

  if (!hasValidFileSignature(file.buffer, ext)) {
    return {
      ok: false,
      message: `This file does not appear to be a valid ${ext.replace('.', '').toUpperCase()} document.`,
    };
  }

  return { ok: true, mimeType: expectedMime, safeName, ext };
}

// Simple per-IP sliding-window rate limiter for Gemini endpoints
const requestLog = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const timestamps = (requestLog.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many document requests in a short period. Please wait a minute and try again.',
    });
    return;
  }
  timestamps.push(now);
  requestLog.set(key, timestamps);
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
    fields: 10,
    fieldSize: 100 * 1024,
  },
});

type DocumentBlock =
  | { type: 'document'; mime_type: string; data: string }
  | { type: 'document'; mime_type: string; uri: string };

async function prepareDocumentInput(
  buffer: Buffer,
  mimeType: string,
  displayName: string
): Promise<{ block: DocumentBlock; cleanup: () => Promise<void> }> {
  if (buffer.length <= INLINE_LIMIT_BYTES) {
    return {
      block: {
        type: 'document',
        mime_type: mimeType,
        data: buffer.toString('base64'),
      },
      cleanup: async () => {},
    };
  }

  const ai = getGeminiClient();
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  const blob = new Blob([arrayBuffer], { type: mimeType });
  const uploaded = await ai.files.upload({
    file: blob,
    config: {
      mimeType,
      displayName,
    },
  });

  if (!uploaded.uri) {
    throw new Error('Failed to obtain file URI after uploading large document.');
  }

  return {
    block: {
      type: 'document',
      mime_type: mimeType,
      uri: uploaded.uri,
    },
    cleanup: async () => {
      if (uploaded.name) {
        try {
          await ai.files.delete({ name: uploaded.name });
        } catch {
          // Best-effort cleanup for temporary remote file
        }
      }
    },
  };
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short descriptive title for the document.' },
    documentType: {
      type: 'string',
      description: 'Detected category, e.g. Flight E-Ticket, Train Ticket, Hotel Itinerary, Travel Expense Sheet, Trip Presentation, Policy Document, Report.',
    },
    summary: {
      type: 'string',
      description: 'Concise 2-4 sentence executive summary grounded strictly in the document.',
    },
    keyPoints: {
      type: 'array',
      items: { type: 'string' },
      description: '4-8 concise key takeaways or highlights directly supported by the document.',
    },
    structuredFields: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['label', 'value'],
      },
      description: 'Important extracted key-value facts (dates, PNR/booking refs, routes, travelers, totals, contacts, organizations, etc.). Empty array if none.',
    },
    tables: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          columns: { type: 'array', items: { type: 'string' } },
          rows: {
            type: 'array',
            items: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
        required: ['title', 'columns', 'rows'],
      },
      description: 'Up to 3 concise structured tables extracted from spreadsheets, itineraries, line items, or slides. Cap rows per table at 25.',
    },
    actionItems: {
      type: 'array',
      items: { type: 'string' },
      description: 'Deadlines, check-in rules, baggage/cancellation policies, required actions, or notable alerts found in the document.',
    },
    suggestedQuestions: {
      type: 'array',
      items: { type: 'string' },
      description: '4 specific follow-up questions a user might ask that can be answered from this document.',
    },
  },
  required: [
    'title',
    'documentType',
    'summary',
    'keyPoints',
    'structuredFields',
    'tables',
    'actionItems',
    'suggestedQuestions',
  ],
};

function sanitizeHistory(rawHistory: unknown): Array<{ role: 'user' | 'assistant'; text: string }> {
  if (typeof rawHistory !== 'string' || !rawHistory.trim()) return [];
  try {
    const parsed = JSON.parse(rawHistory);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(-MAX_HISTORY_TURNS)
      .filter(
        (item): item is { role: 'user' | 'assistant'; text: string } =>
          item !== null &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .map((item) => ({
        role: item.role,
        text: item.text.trim().slice(0, MAX_QUESTION_LENGTH),
      }));
  } catch {
    return [];
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Analyze uploaded document: summarize, extract structured data, suggest Q&A prompts
  app.post(
    '/api/documents/analyze',
    rateLimit,
    upload.single('file'),
    async (req: Request, res: Response) => {
      const validation = validateUploadedFile(req.file);
      if (!validation.ok || !validation.mimeType || !validation.safeName || !validation.ext) {
        res.status(400).json({ error: validation.message || 'Invalid document upload.' });
        return;
      }

      const rawFocus = typeof req.body?.focus === 'string' ? req.body.focus.trim().slice(0, 300) : '';
      const file = req.file!;

      let cleanup = async () => {};
      try {
        const ai = getGeminiClient();
        const prepared = await prepareDocumentInput(file.buffer, validation.mimeType, validation.safeName);
        cleanup = prepared.cleanup;

        const focusInstruction = rawFocus
          ? `\nUser focus/context: "${rawFocus}". Prioritize extracting details relevant to this focus while staying accurate.`
          : '';

        const promptText =
          `Analyze the attached document ("${validation.safeName}", type: ${validation.mimeType}) carefully.` +
          focusInstruction +
          `\nExtract only facts directly stated in the document. Do not invent missing dates, prices, names, or policies. ` +
          `If this is a travel booking, itinerary, receipt, or expense sheet, capture booking IDs/PNRs, travelers, origins/destinations, departure/arrival times, total costs, and rules in structuredFields and tables. ` +
          `For any other business or personal document, extract the most relevant structured facts and tabular summaries.`;

        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: GEMINI_MODEL,
            system_instruction:
              'You are a precise document analyst integrated into the VoyageX travel booking platform. ' +
              'Every fact, number, date, table cell, and summary statement MUST be strictly grounded in the uploaded file. ' +
              'Never fabricate missing information; omit unknown fields or mark them clearly as not stated in the document. ' +
              'Return valid JSON matching the requested schema.',
            input: [
              prepared.block,
              { type: 'text', text: promptText },
            ],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: ANALYSIS_RESPONSE_SCHEMA,
            },
            store: false,
          })
        );

        const rawText = interaction.output_text?.trim();
        if (!rawText) {
          res.status(502).json({ error: 'The model returned an empty analysis response. Please try again.' });
          return;
        }

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          res.status(502).json({ error: 'Unable to parse structured analysis from the model response. Please try again.' });
          return;
        }

        res.json({
          fileName: validation.safeName,
          fileSize: file.size,
          mimeType: validation.mimeType,
          fileType: validation.ext.replace('.', '').toUpperCase(),
          usedFilesApi: file.size > INLINE_LIMIT_BYTES,
          analysis: parsed,
        });
      } catch (error) {
        const formatted = formatGeminiError(error);
        res.status(formatted.status).json({ error: formatted.message });
      } finally {
        await cleanup();
      }
    }
  );

  // Answer follow-up questions strictly grounded in the uploaded document
  app.post(
    '/api/documents/ask',
    rateLimit,
    upload.single('file'),
    async (req: Request, res: Response) => {
      const validation = validateUploadedFile(req.file);
      if (!validation.ok || !validation.mimeType || !validation.safeName || !validation.ext) {
        res.status(400).json({ error: validation.message || 'Invalid document upload.' });
        return;
      }

      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      if (!question) {
        res.status(400).json({ error: 'Please enter a question about the document.' });
        return;
      }
      if (question.length > MAX_QUESTION_LENGTH) {
        res.status(400).json({ error: `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.` });
        return;
      }

      const history = sanitizeHistory(req.body?.history);
      const file = req.file!;

      let cleanup = async () => {};
      try {
        const ai = getGeminiClient();
        const prepared = await prepareDocumentInput(file.buffer, validation.mimeType, validation.safeName);
        cleanup = prepared.cleanup;

        const historyText =
          history.length > 0
            ? `\n\nPrevious conversation about this document:\n` +
              history.map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n')
            : '';

        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: GEMINI_MODEL,
            system_instruction:
              'You are a careful document Q&A assistant inside VoyageX. ' +
              'Answer ONLY using facts present in the attached document. ' +
              'If the document does not contain the answer, clearly say that it is not stated in the uploaded file instead of guessing. ' +
              'Cite page numbers, slide numbers, sheet names, or section headings when visible in the document. ' +
              'Keep responses clear, well-structured, and concise using plain text and simple bullet points.',
            input: [
              prepared.block,
              {
                type: 'text',
                text: `Document filename: "${validation.safeName}".${historyText}\n\nUser question: ${question}`,
              },
            ],
            store: false,
          })
        );

        const answer = interaction.output_text?.trim();
        if (!answer) {
          res.status(502).json({ error: 'The model returned an empty answer. Please try again.' });
          return;
        }

        res.json({
          answer,
          question,
        });
      } catch (error) {
        const formatted = formatGeminiError(error);
        res.status(formatted.status).json({ error: formatted.message });
      } finally {
        await cleanup();
      }
    }
  );

  // Clean error handler for multer & JSON parsing errors
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/')) {
      next(err);
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'File exceeds the 25 MB maximum upload limit.' });
        return;
      }
      res.status(400).json({ error: 'Invalid file upload request. Please upload a single supported document.' });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON payload.' });
      return;
    }
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoyageX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
