import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  FileText,
  Mail,
  MessageSquare,
} from 'lucide-react';
import type { ToolId } from '../types/assistant';
import { ResponsibleAiNotice } from './SharedUI';

interface DashboardHomeProps {
  onSelectTool: (tool: ToolId) => void;
}

const TOOL_CARDS: Array<{
  id: Exclude<ToolId, 'dashboard'>;
  name: string;
  category: string;
  description: string;
  outcome: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'email',
    name: 'Smart Email Generator',
    category: 'Communication',
    description:
      'Turn rough bullet points, recipient context, and tone into a ready-to-edit subject line and email body.',
    outcome: 'Preserves commitments and flags missing details with placeholders',
    icon: Mail,
  },
  {
    id: 'meeting',
    name: 'Meeting Notes Summarizer',
    category: 'Operations',
    description:
      'Paste raw meeting notes or transcripts to extract a concise summary, key decisions, deadlines, and an action table.',
    outcome: 'Transfers extracted action items directly to the Task Planner',
    icon: FileText,
  },
  {
    id: 'planner',
    name: 'AI Task Planner',
    category: 'Scheduling',
    description:
      'Convert unscheduled tasks, working hours, and constraints into a prioritized Daily or Weekly time-block plan.',
    outcome: 'Flags scheduling conflicts, overflow tasks, and assumptions',
    icon: CalendarClock,
  },
  {
    id: 'research',
    name: 'AI Research Assistant',
    category: 'Analysis',
    description:
      'Synthesize a workplace question or pasted article into key findings, practical implications, and next steps.',
    outcome: 'Separates grounded source facts from general AI analysis',
    icon: BookOpen,
  },
  {
    id: 'chat',
    name: 'AI Chatbot',
    category: 'Assistant',
    description:
      'Collaborate in an active session for drafting, brainstorming, planning, and clarifying workplace topics.',
    outcome: 'Keeps session context and asks focused follow-up questions',
    icon: MessageSquare,
  },
];

export function DashboardHome({ onSelectTool }: DashboardHomeProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-medium text-indigo-700">
              CAPACITI AI Skills Acceleration · Workplace Suite
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Turn everyday workplace information into clear, editable outputs
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Draft emails, extract structured decisions from meeting transcripts,
              build prioritized schedules, synthesize research, and brainstorm
              in one unified workspace. Every output stays editable for human
              review before you copy or share it.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={() => onSelectTool('meeting')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <span>Start with meeting notes</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTool('chat')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <span>Open AI Chatbot</span>
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-medium text-slate-500">
            Recommended end-to-end workflow
          </p>
          <ol className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                01
              </span>
              <span className="text-slate-700">
                Paste meeting notes to extract decisions and action items.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                02
              </span>
              <span className="text-slate-700">
                Send action items to the Task Planner and build your schedule.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                03
              </span>
              <span className="text-slate-700">
                Draft a tailored follow-up email with verified commitments.
              </span>
            </li>
          </ol>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="tools-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Workplace Tools
          </h2>
          <span className="text-xs text-slate-500">
            5 tools · Active session only
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/20"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {tool.category}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                      {tool.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs">
                  <span className="text-slate-500 line-clamp-1">
                    {tool.outcome}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-indigo-600 whitespace-nowrap shrink-0">
                    Open
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <ResponsibleAiNotice />
    </div>
  );
}
