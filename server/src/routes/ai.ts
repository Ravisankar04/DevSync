import { Router } from 'express';
import { aiRequestSchema } from '@devsync/shared';
import { env, isAiConfigured } from '../config/env.js';
import { asyncHandler, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/security.js';
import { prisma, assertDb } from '../lib/prisma.js';

export const aiRouter = Router();
aiRouter.use(requireAuth, aiLimiter);

const prompts: Record<string, string> = {
  explain: 'Explain the following code clearly and concisely.',
  generate: 'Generate high-quality code based on the request.',
  fix: 'Find and fix bugs in the following code. Return corrected code and brief explanation.',
  optimize: 'Optimize the following code for readability and performance.',
  tests: 'Generate thorough unit tests for the following code.',
  docs: 'Generate documentation comments / JSDoc for the following code.',
  readme: 'Generate a professional README.md for this project/code.',
  refactor: 'Refactor the following code using best practices without changing behavior.',
  explain_error: 'Explain the runtime/compile error and how to fix it.',
  performance: 'Suggest concrete performance improvements.',
  best_practices: 'Review this code and suggest best practices improvements.',
};

aiRouter.post(
  '/stream',
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!isAiConfigured) {
      throw new AppError('OpenRouter API key is not configured', 503, 'AI_NOT_CONFIGURED');
    }
    const input = aiRequestSchema.parse(req.body);
    const system = `You are DevSync AI, an expert pair-programming assistant inside a collaborative IDE.
Respond with practical, production-quality guidance. Prefer concise markdown.
Language context: ${input.language}.`;

    const userContent = [
      prompts[input.action],
      input.prompt ? `User request: ${input.prompt}` : '',
      input.errorMessage ? `Error:\n${input.errorMessage}` : '',
      'Code:\n```' + input.language + '\n' + input.code + '\n```',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': env.CLIENT_URL,
        'X-Title': 'DevSync',
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        stream: true,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userContent },
        ],
      }),
    });

    if (!response.ok || !response.body) {
      const text = await response.text();
      throw new AppError(`AI provider error: ${text}`, 502, 'AI_PROVIDER_ERROR');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let full = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      full += chunk;
      res.write(chunk);
    }

    res.write('\n\ndata: [DONE]\n\n');
    res.end();

    try {
      await assertDb();
      await prisma.notification.create({
        data: {
          userId: req.user!.id,
          type: 'AI_FINISHED',
          title: 'AI response ready',
          body: `Completed ${input.action} request`,
          metadata: { action: input.action },
        },
      });
    } catch {
      // non-fatal
    }
  }),
);
