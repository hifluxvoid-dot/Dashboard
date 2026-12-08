import type {
  EmailInput,
  EmailOutput,
  MeetingInput,
  MeetingOutput,
  PlannerInput,
  PlannerOutput,
  ResearchInput,
  ResearchOutput,
} from '../types/assistant';

export interface HealthStatus {
  ok: boolean;
  aiConfigured: boolean;
}

export class ApiRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function postJson<TRequest, TResponse>(
  url: string,
  payload: TRequest,
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiRequestError(
      'Unable to reach the server. Please check your connection and try again.',
      0,
      'NETWORK_ERROR',
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON server response
  }

  if (!response.ok) {
    const errObj = data as { error?: string; code?: string } | null;
    throw new ApiRequestError(
      errObj?.error || `Request failed with status ${response.status}.`,
      response.status,
      errObj?.code,
    );
  }

  return data as TResponse;
}

export async function fetchHealthStatus(): Promise<HealthStatus> {
  const response = await fetch('/api/health');
  if (!response.ok) {
    return { ok: false, aiConfigured: false };
  }
  return (await response.json()) as HealthStatus;
}

export function generateEmail(input: EmailInput): Promise<EmailOutput> {
  return postJson<EmailInput, EmailOutput>('/api/tools/email', input);
}

export function summarizeMeeting(input: MeetingInput): Promise<MeetingOutput> {
  return postJson<MeetingInput, MeetingOutput>('/api/tools/meeting', input);
}

export function generateTaskPlan(input: PlannerInput): Promise<PlannerOutput> {
  return postJson<PlannerInput, PlannerOutput>('/api/tools/planner', input);
}

export function generateResearchBrief(
  input: ResearchInput,
): Promise<ResearchOutput> {
  return postJson<ResearchInput, ResearchOutput>('/api/tools/research', input);
}

export function sendChatMessages(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
): Promise<{ reply: string }> {
  return postJson<
    { messages: Array<{ role: 'user' | 'assistant'; content: string }> },
    { reply: string }
  >('/api/tools/chat', { messages });
}
