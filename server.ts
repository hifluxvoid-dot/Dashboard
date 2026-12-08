import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import {
  emailPromptTemplate,
  meetingPromptTemplate,
  plannerPromptTemplate,
  researchPromptTemplate,
  chatPromptTemplate,
} from './server/prompts.ts';
import type {
  EmailInput,
  MeetingInput,
  PlannerInput,
  ResearchInput,
} from './src/types/assistant.ts';

const MODEL_NAME = 'gemini-4-hydrogen';
const PORT = Number(process.env.PORT) || 3000;

function isApiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getAiClient(): GoogleGenAI | null {
  if (!isApiKeyConfigured()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const message = err instanceof Error ? err.message : String(err);
      const isTransient =
        status === 503 ||
        status === 500 ||
        message.includes('UNAVAILABLE') ||
        message.includes('timeout');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) =>
        setTimeout(resolve, 400 * Math.pow(2, attempt)),
      );
    }
  }
  throw lastError;
}

function handleApiError(err: unknown, res: Response) {
  const status = (err as { status?: number })?.status;
  const rawMessage = err instanceof Error ? err.message : 'Unknown AI error';
  const lower = rawMessage.toLowerCase();

  if (
    status === 400 &&
    (lower.includes('api_key_invalid') || lower.includes('api key'))
  ) {
    return res.status(503).json({
      error:
        'The server AI key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
      code: 'AI_KEY_INVALID',
    });
  }

  if (status === 403 || lower.includes('permission_denied')) {
    return res.status(503).json({
      error:
        'AI service permission was denied. Please check your configured API key permissions.',
      code: 'AI_PERMISSION_DENIED',
    });
  }

  if (status === 429 || lower.includes('resource_exhausted')) {
    return res.status(429).json({
      error:
        'The AI service is currently rate-limited. Please wait a moment and try again.',
      code: 'AI_RATE_LIMITED',
    });
  }

  if (status === 404 || lower.includes('not_found')) {
    return res.status(502).json({
      error:
        'The configured AI model could not be reached. Please try again later or check server configuration.',
      code: 'AI_MODEL_NOT_FOUND',
    });
  }

  if (status === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return res.status(503).json({
      error:
        'The AI service is temporarily busy due to high demand. Your input has been preserved—please try again in a moment.',
      code: 'AI_TEMPORARILY_UNAVAILABLE',
    });
  }

  return res.status(502).json({
    error: `AI request failed: ${rawMessage}`,
    code: 'AI_UPSTREAM_ERROR',
  });
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackError: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(fallbackError);
  }
  return JSON.parse(rawText.trim()) as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: isApiKeyConfigured(),
    });
  });

  app.post('/api/tools/email', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in server secrets to enable generation.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const body = req.body as Partial<EmailInput>;
    const recipient = typeof body.recipient === 'string' ? body.recipient.trim() : '';
    const purpose = typeof body.purpose === 'string' ? body.purpose.trim() : '';
    const keyPoints = typeof body.keyPoints === 'string' ? body.keyPoints.trim() : '';
    const tone =
      body.tone === 'Formal' || body.tone === 'Friendly' || body.tone === 'Persuasive'
        ? body.tone
        : null;

    if (!recipient || !purpose || !keyPoints || !tone) {
      return res.status(400).json({
        error:
          'Please complete recipient, purpose, key points, and preferred tone before generating an email.',
        code: 'VALIDATION_ERROR',
      });
    }

    if (recipient.length > 500 || purpose.length > 1000 || keyPoints.length > 15000) {
      return res.status(400).json({
        error: 'Input exceeds maximum allowed length.',
        code: 'VALIDATION_ERROR',
      });
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: emailPromptTemplate.buildUserPrompt({
            recipient,
            purpose,
            keyPoints,
            tone,
          }),
          config: {
            systemInstruction: emailPromptTemplate.buildSystemInstruction(),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subject: {
                  type: Type.STRING,
                  description: 'Concise, clear email subject line.',
                },
                body: {
                  type: Type.STRING,
                  description: 'Complete editable email body with greeting and sign-off.',
                },
                placeholdersUsed: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'List of bracketed placeholders inserted for missing info.',
                },
              },
              required: ['subject', 'body', 'placeholdersUsed'],
            },
          },
        }),
      );

      const data = parseJsonResponse(
        response.text,
        'The AI model returned an empty email draft.',
      );
      return res.json(data);
    } catch (err: unknown) {
      return handleApiError(err, res);
    }
  });

  app.post('/api/tools/meeting', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in server secrets to enable generation.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const body = req.body as Partial<MeetingInput>;
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    if (!notes) {
      return res.status(400).json({
        error: 'Please paste meeting notes or a transcript before summarizing.',
        code: 'VALIDATION_ERROR',
      });
    }

    if (notes.length > 40000) {
      return res.status(400).json({
        error: 'Meeting notes exceed the 40,000-character session limit.',
        code: 'VALIDATION_ERROR',
      });
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: meetingPromptTemplate.buildUserPrompt({ notes }),
          config: {
            systemInstruction: meetingPromptTemplate.buildSystemInstruction(),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description: 'Short, factual executive summary of the meeting.',
                },
                keyDecisions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Explicit decisions recorded in the notes.',
                },
                actionItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      task: { type: Type.STRING },
                      owner: { type: Type.STRING },
                      dueDate: { type: Type.STRING },
                    },
                    required: ['id', 'task', 'owner', 'dueDate'],
                  },
                  description: 'Action items extracted from the meeting.',
                },
                deadlines: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Explicit deadlines or target dates mentioned.',
                },
              },
              required: ['summary', 'keyDecisions', 'actionItems', 'deadlines'],
            },
          },
        }),
      );

      const parsed = parseJsonResponse<{
        summary: string;
        keyDecisions: string[];
        actionItems: Array<{ id?: string; task: string; owner?: string; dueDate?: string }>;
        deadlines: string[];
      }>(response.text, 'The AI model returned an empty meeting summary.');

      // Normalize missing owner / dueDate defensively on server as well
      const normalized = {
        summary: parsed.summary || '',
        keyDecisions: Array.isArray(parsed.keyDecisions) ? parsed.keyDecisions : [],
        actionItems: Array.isArray(parsed.actionItems)
          ? parsed.actionItems.map((item, idx) => ({
              id: item.id || `act-${idx + 1}`,
              task: item.task || 'Untitled task',
              owner: item.owner?.trim() || 'Not specified',
              dueDate: item.dueDate?.trim() || 'Not specified',
            }))
          : [],
        deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
      };

      return res.json(normalized);
    } catch (err: unknown) {
      return handleApiError(err, res);
    }
  });

  app.post('/api/tools/planner', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in server secrets to enable generation.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const body = req.body as Partial<PlannerInput>;
    const tasksText = typeof body.tasksText === 'string' ? body.tasksText.trim() : '';
    const workingHours =
      typeof body.workingHours === 'string' ? body.workingHours.trim() : '';
    const constraints =
      typeof body.constraints === 'string' ? body.constraints.trim() : '';
    const planType =
      body.planType === 'Daily' || body.planType === 'Weekly' ? body.planType : null;

    if (!tasksText || !workingHours || !planType) {
      return res.status(400).json({
        error:
          'Please provide a task list, your available working hours, and choose Daily or Weekly.',
        code: 'VALIDATION_ERROR',
      });
    }

    if (tasksText.length > 20000 || workingHours.length > 500 || constraints.length > 5000) {
      return res.status(400).json({
        error: 'Planner inputs exceed maximum allowed length.',
        code: 'VALIDATION_ERROR',
      });
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: plannerPromptTemplate.buildUserPrompt({
            tasksText,
            workingHours,
            constraints,
            planType,
          }),
          config: {
            systemInstruction: plannerPromptTemplate.buildSystemInstruction(),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                planSummary: {
                  type: Type.STRING,
                  description: 'Brief overview of scheduling strategy and prioritization.',
                },
                schedule: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      dayOrSlot: { type: Type.STRING },
                      timeBlock: { type: Type.STRING },
                      task: { type: Type.STRING },
                      priority: { type: Type.STRING },
                      estimatedDuration: { type: Type.STRING },
                      notes: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'dayOrSlot',
                      'timeBlock',
                      'task',
                      'priority',
                      'estimatedDuration',
                      'notes',
                    ],
                  },
                },
                conflicts: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Scheduling conflicts, tight deadlines, or capacity clashes.',
                },
                unscheduledTasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      task: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['task', 'reason'],
                  },
                },
                assumptions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Explicit assumptions made about duration or availability.',
                },
              },
              required: [
                'planSummary',
                'schedule',
                'conflicts',
                'unscheduledTasks',
                'assumptions',
              ],
            },
          },
        }),
      );

      const data = parseJsonResponse(
        response.text,
        'The AI model returned an empty schedule.',
      );
      return res.json(data);
    } catch (err: unknown) {
      return handleApiError(err, res);
    }
  });

  app.post('/api/tools/research', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in server secrets to enable generation.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const body = req.body as Partial<ResearchInput>;
    const topicOrQuestion =
      typeof body.topicOrQuestion === 'string' ? body.topicOrQuestion.trim() : '';
    const articleText =
      typeof body.articleText === 'string' ? body.articleText.trim() : '';

    if (!topicOrQuestion && !articleText) {
      return res.status(400).json({
        error: 'Please enter a topic/question or paste article text to analyze.',
        code: 'VALIDATION_ERROR',
      });
    }

    if (topicOrQuestion.length > 2000 || articleText.length > 45000) {
      return res.status(400).json({
        error: 'Research input exceeds maximum allowed length.',
        code: 'VALIDATION_ERROR',
      });
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: researchPromptTemplate.buildUserPrompt({
            topicOrQuestion,
            articleText,
          }),
          config: {
            systemInstruction: researchPromptTemplate.buildSystemInstruction(),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                mode: { type: Type.STRING },
                modeLabel: { type: Type.STRING },
                overview: { type: Type.STRING },
                keyFindings: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                practicalImplications: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedNextSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                additionalAnalysis: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                verificationFlags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                citedSources: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'mode',
                'modeLabel',
                'overview',
                'keyFindings',
                'practicalImplications',
                'recommendedNextSteps',
                'additionalAnalysis',
                'verificationFlags',
                'citedSources',
              ],
            },
          },
        }),
      );

      const parsed = parseJsonResponse<{
        mode?: string;
        modeLabel?: string;
        overview: string;
        keyFindings: string[];
        practicalImplications: string[];
        recommendedNextSteps: string[];
        additionalAnalysis: string[];
        verificationFlags: string[];
        citedSources: string[];
      }>(response.text, 'The AI model returned an empty research brief.');

      const hasArticle = Boolean(articleText);
      const enforcedMode = hasArticle ? 'grounded_in_text' : 'general_knowledge';
      return res.json({
        ...parsed,
        mode: enforcedMode,
        modeLabel:
          parsed.modeLabel ||
          (hasArticle
            ? 'Grounded in supplied article text (with labeled AI analysis)'
            : 'AI-generated overview (general model knowledge — verify key facts)'),
        citedSources: hasArticle ? parsed.citedSources || [] : [],
      });
    } catch (err: unknown) {
      return handleApiError(err, res);
    }
  });

  app.post('/api/tools/chat', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI service is not configured yet. Set GEMINI_API_KEY in server secrets to enable generation.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const body = req.body as {
      messages?: Array<{ role?: string; content?: string }>;
    };

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return res.status(400).json({
        error: 'Please enter a message to start or continue the conversation.',
        code: 'VALIDATION_ERROR',
      });
    }

    const sanitizedMessages = body.messages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
      .slice(-30);

    if (
      sanitizedMessages.length === 0 ||
      sanitizedMessages[sanitizedMessages.length - 1].role !== 'user'
    ) {
      return res.status(400).json({
        error: 'The latest message in the conversation must be from the user.',
        code: 'VALIDATION_ERROR',
      });
    }

    try {
      const contents = sanitizedMessages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content.trim() }],
      }));

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction: chatPromptTemplate.buildSystemInstruction(),
          },
        }),
      );

      const reply = response.text?.trim();
      if (!reply) {
        throw new Error('The AI model returned an empty chat reply.');
      }

      return res.json({ reply });
    } catch (err: unknown) {
      return handleApiError(err, res);
    }
  });

  // Vite middleware in development, static assets in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Workplace Productivity Assistant server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
