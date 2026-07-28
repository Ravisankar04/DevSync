import { Router } from 'express';
import { executeCodeSchema } from '@devsync/shared';
import { env } from '../config/env.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { executeLimiter } from '../middleware/security.js';

export const executeRouter = Router();
executeRouter.use(requireAuth, executeLimiter);

const pistonLanguageMap: Record<string, { language: string; version: string }> = {
  javascript: { language: 'javascript', version: '18.15.0' },
  typescript: { language: 'typescript', version: '5.0.3' },
  python: { language: 'python', version: '3.10.0' },
  cpp: { language: 'c++', version: '10.2.0' },
  java: { language: 'java', version: '15.0.2' },
};

executeRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = executeCodeSchema.parse(req.body);

    if (input.language === 'html' || input.language === 'css') {
      const html =
        input.language === 'html'
          ? input.code
          : `<!DOCTYPE html><html><head><style>${input.code}</style></head><body></body></html>`;
      return ok(res, {
        language: input.language,
        status: 'completed',
        stdout: '',
        stderr: '',
        previewHtml: html,
        runTimeMs: 0,
      });
    }

    const mapped = pistonLanguageMap[input.language];
    if (!mapped) throw new AppError('Unsupported language', 400, 'UNSUPPORTED_LANGUAGE');

    const started = Date.now();
    const response = await fetch(`${env.PISTON_API_URL}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: mapped.language,
        version: mapped.version,
        files: [
          {
            name:
              input.language === 'java'
                ? 'Main.java'
                : input.language === 'cpp'
                  ? 'main.cpp'
                  : input.language === 'python'
                    ? 'main.py'
                    : input.language === 'typescript'
                      ? 'main.ts'
                      : 'main.js',
            content: input.code,
          },
          ...(input.files ?? []),
        ],
        stdin: input.stdin ?? '',
        run_timeout: 5000,
        compile_timeout: 10000,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new AppError(`Execution service error: ${text}`, 502, 'EXECUTION_ERROR');
    }

    const result = (await response.json()) as {
      run?: { stdout?: string; stderr?: string; code?: number; output?: string };
      compile?: { stdout?: string; stderr?: string; code?: number };
    };

    const stderr = [result.compile?.stderr, result.run?.stderr].filter(Boolean).join('\n');
    const stdout = result.run?.stdout ?? result.run?.output ?? '';

    return ok(res, {
      language: input.language,
      status: stderr && (result.run?.code ?? 0) !== 0 ? 'error' : 'completed',
      stdout,
      stderr,
      exitCode: result.run?.code ?? 0,
      runTimeMs: Date.now() - started,
    });
  }),
);
