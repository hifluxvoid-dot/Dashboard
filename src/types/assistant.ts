export type ToolId =
  | 'dashboard'
  | 'email'
  | 'meeting'
  | 'planner'
  | 'research'
  | 'chat';

export type EmailTone = 'Formal' | 'Friendly' | 'Persuasive';

export interface EmailInput {
  recipient: string;
  purpose: string;
  keyPoints: string;
  tone: EmailTone;
}

export interface EmailOutput {
  subject: string;
  body: string;
  placeholdersUsed: string[];
}

export interface MeetingInput {
  notes: string;
}

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  dueDate: string;
}

export interface MeetingOutput {
  summary: string;
  keyDecisions: string[];
  actionItems: ActionItem[];
  deadlines: string[];
}

export type PlanPeriod = 'Daily' | 'Weekly';
export type PriorityLevel =
  | 'Urgent & Important'
  | 'Important'
  | 'Urgent'
  | 'Standard';

export interface PlannerInput {
  tasksText: string;
  workingHours: string;
  constraints: string;
  planType: PlanPeriod;
}

export interface ScheduleBlock {
  id: string;
  dayOrSlot: string;
  timeBlock: string;
  task: string;
  priority: PriorityLevel;
  estimatedDuration: string;
  notes: string;
}

export interface UnscheduledTask {
  task: string;
  reason: string;
}

export interface PlannerOutput {
  planSummary: string;
  schedule: ScheduleBlock[];
  conflicts: string[];
  unscheduledTasks: UnscheduledTask[];
  assumptions: string[];
}

export interface ResearchInput {
  topicOrQuestion: string;
  articleText: string;
}

export interface ResearchOutput {
  mode: 'grounded_in_text' | 'general_knowledge';
  modeLabel: string;
  overview: string;
  keyFindings: string[];
  practicalImplications: string[];
  recommendedNextSteps: string[];
  additionalAnalysis: string[];
  verificationFlags: string[];
  citedSources: string[];
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface PlannerPrefill {
  sourceLabel: string;
  actionItems: ActionItem[];
  deadlines: string[];
  summaryContext: string;
}

export interface EmailPrefill {
  sourceLabel: string;
  recipient: string;
  purpose: string;
  keyPoints: string;
  tone: EmailTone;
}
