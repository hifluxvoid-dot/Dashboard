import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  EmailPrefill,
  PlanPeriod,
  PlannerOutput,
  PlannerPrefill,
  PriorityLevel,
  ScheduleBlock,
  UnscheduledTask,
} from '../../types/assistant';
import { PLANNER_EXAMPLE } from '../../data/examples';
import { generateTaskPlan } from '../../lib/api';
import {
  CopyButton,
  ResponsibleAiNotice,
  StatusFeedback,
  ToolHeader,
} from '../SharedUI';

const PLAN_PERIODS: PlanPeriod[] = ['Daily', 'Weekly'];
const PRIORITIES: PriorityLevel[] = [
  'Urgent & Important',
  'Important',
  'Urgent',
  'Standard',
];

interface TaskPlannerToolProps {
  prefill: PlannerPrefill | null;
  onConsumePrefill: () => void;
  onDraftFollowUpEmail: (prefill: EmailPrefill) => void;
}

export function TaskPlannerTool({
  prefill,
  onConsumePrefill,
  onDraftFollowUpEmail,
}: TaskPlannerToolProps) {
  const [tasksText, setTasksText] = useState('');
  const [workingHours, setWorkingHours] = useState('09:00 - 17:00');
  const [constraints, setConstraints] = useState('');
  const [planType, setPlanType] = useState<PlanPeriod>('Daily');

  const [planSummary, setPlanSummary] = useState('');
  const [schedule, setSchedule] = useState<ScheduleBlock[]>([]);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [unscheduledTasks, setUnscheduledTasks] = useState<UnscheduledTask[]>([]);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [hasOutput, setHasOutput] = useState(false);

  const [prefillBanner, setPrefillBanner] = useState<string | null>(null);
  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (prefill) {
      const formattedTasks = prefill.actionItems
        .map((item, idx) => {
          const ownerPart =
            item.owner && item.owner !== 'Not specified'
              ? `Owner: ${item.owner}`
              : 'Owner: Not specified';
          const duePart =
            item.dueDate && item.dueDate !== 'Not specified'
              ? `Due: ${item.dueDate}`
              : 'Due: Not specified';
          return `${idx + 1}. ${item.task} (${ownerPart}, ${duePart})`;
        })
        .join('\n');

      setTasksText(formattedTasks);
      if (prefill.deadlines.length > 0) {
        setConstraints(
          `Meeting deadlines to respect:\n${prefill.deadlines.map((d) => `- ${d}`).join('\n')}`,
        );
      }
      setPlanType(prefill.actionItems.length > 5 ? 'Weekly' : 'Daily');
      setIsSampleLoaded(false);
      setPrefillBanner(
        `Imported ${prefill.actionItems.length} action item(s) from ${prefill.sourceLabel}. Review or edit the task list, working hours, and plan horizon before generating your schedule.`,
      );
      setFeedback(null);
      onConsumePrefill();
    }
  }, [prefill, onConsumePrefill]);

  const runPlanner = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tasksText.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please enter at least one task before generating a schedule.',
      });
      return;
    }
    if (!workingHours.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please specify your available working hours.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const result: PlannerOutput = await generateTaskPlan({
        tasksText,
        workingHours,
        constraints,
        planType,
      });
      setPlanSummary(result.planSummary || '');
      setSchedule(result.schedule || []);
      setConflicts(result.conflicts || []);
      setUnscheduledTasks(result.unscheduledTasks || []);
      setAssumptions(result.assumptions || []);
      setHasOutput(true);
      setFeedback({
        type: 'success',
        message: `${planType} schedule generated. Review time blocks, conflicts, and assumptions below.`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to generate schedule. Your task list has been preserved.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadExample = () => {
    setTasksText(PLANNER_EXAMPLE.tasksText);
    setWorkingHours(PLANNER_EXAMPLE.workingHours);
    setConstraints(PLANNER_EXAMPLE.constraints);
    setPlanType(PLANNER_EXAMPLE.planType);
    setPrefillBanner(null);
    setIsSampleLoaded(true);
    setFeedback({
      type: 'success',
      message: 'Sample workplace tasks loaded. Click "Generate schedule" to test.',
    });
  };

  const handleReset = () => {
    setTasksText('');
    setWorkingHours('09:00 - 17:00');
    setConstraints('');
    setPlanType('Daily');
    setPlanSummary('');
    setSchedule([]);
    setConflicts([]);
    setUnscheduledTasks([]);
    setAssumptions([]);
    setHasOutput(false);
    setPrefillBanner(null);
    setIsSampleLoaded(false);
    setFeedback(null);
  };

  const updateBlock = (
    id: string,
    field: keyof Omit<ScheduleBlock, 'id'>,
    value: string,
  ) => {
    setSchedule((prev) =>
      prev.map((block) =>
        block.id === id ? { ...block, [field]: value } : block,
      ),
    );
  };

  const addScheduleBlock = () => {
    setSchedule((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}`,
        dayOrSlot: planType === 'Weekly' ? 'Day 1' : 'Today',
        timeBlock: '16:00 - 16:30',
        task: '',
        priority: 'Standard',
        estimatedDuration: '30 mins',
        notes: '',
      },
    ]);
  };

  const removeScheduleBlock = (id: string) => {
    setSchedule((prev) => prev.filter((b) => b.id !== id));
  };

  const buildCopyText = () => {
    const blocksText = schedule
      .map(
        (b) =>
          `- [${b.dayOrSlot} | ${b.timeBlock}] ${b.task} (${b.priority}, ${b.estimatedDuration})${b.notes ? ` — ${b.notes}` : ''}`,
      )
      .join('\n');

    const parts = [
      `${planType.toUpperCase()} SCHEDULE SUMMARY\n${planSummary}`,
      `SCHEDULE\n${blocksText || 'No scheduled blocks'}`,
      conflicts.length
        ? `CONFLICTS\n${conflicts.map((c) => `- ${c}`).join('\n')}`
        : '',
      unscheduledTasks.length
        ? `UNSCHEDULED TASKS\n${unscheduledTasks.map((u) => `- ${u.task}: ${u.reason}`).join('\n')}`
        : '',
      assumptions.length
        ? `ASSUMPTIONS\n${assumptions.map((a) => `- ${a}`).join('\n')}`
        : '',
    ].filter(Boolean);

    return parts.join('\n\n');
  };

  const handleDraftScheduleEmail = () => {
    const keyPoints = [
      planSummary ? `Schedule overview: ${planSummary}` : '',
      schedule.length
        ? `Planned priorities:\n${schedule
            .slice(0, 6)
            .map(
              (b) =>
                `- ${b.dayOrSlot} (${b.timeBlock}): ${b.task} [${b.priority}]`,
            )
            .join('\n')}`
        : '',
      unscheduledTasks.length
        ? `Items requiring deferral or reassignment:\n${unscheduledTasks
            .map((u) => `- ${u.task} (${u.reason})`)
            .join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    onDraftFollowUpEmail({
      sourceLabel: 'AI Task Planner',
      recipient: 'Team Lead / Project Stakeholders',
      purpose: `Share ${planType.toLowerCase()} work schedule, top priorities, and capacity trade-offs`,
      keyPoints,
      tone: 'Formal',
    });
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        title="AI Task Planner"
        description="Turn your task list, working hours, and priorities into a realistic Daily or Weekly schedule with explicit conflict checks and labeled assumptions."
        isSampleLoaded={isSampleLoaded}
        onLoadExample={handleLoadExample}
        onReset={handleReset}
      />

      {prefillBanner && (
        <StatusFeedback
          type="warning"
          message={prefillBanner}
          onDismiss={() => setPrefillBanner(null)}
        />
      )}

      {feedback && (
        <StatusFeedback
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Input Column */}
        <section
          aria-labelledby="planner-input-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            id="planner-input-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Tasks & Availability
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Review or adjust tasks before generating your prioritized schedule.
          </p>

          <form onSubmit={runPlanner} className="mt-5 space-y-4">
            <div>
              <span className="block text-sm font-medium text-slate-800">
                Plan horizon <span className="text-red-600">*</span>
              </span>
              <div
                role="group"
                aria-label="Plan horizon"
                className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
              >
                {PLAN_PERIODS.map((period) => {
                  const selected = planType === period;
                  return (
                    <button
                      key={period}
                      type="button"
                      onClick={() => setPlanType(period)}
                      aria-pressed={selected}
                      className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {period} plan
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="planner-hours"
                className="block text-sm font-medium text-slate-800"
              >
                Available working hours <span className="text-red-600">*</span>
              </label>
              <input
                id="planner-hours"
                type="text"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                placeholder="e.g., 09:00 - 17:00 (with 1 hour lunch at 12:30)"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="planner-tasks"
                className="block text-sm font-medium text-slate-800"
              >
                Task list <span className="text-red-600">*</span>
              </label>
              <textarea
                id="planner-tasks"
                rows={7}
                value={tasksText}
                onChange={(e) => setTasksText(e.target.value)}
                placeholder="List each task, optional owner, deadline, priority, or duration estimate..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="planner-constraints"
                className="block text-sm font-medium text-slate-800"
              >
                Priorities, deadlines, or duration notes
              </label>
              <textarea
                id="planner-constraints"
                rows={3}
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
                placeholder="Optional: fixed meetings, hard deadlines, or preferred focus blocks..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Building schedule...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate schedule</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Output Column */}
        <section
          aria-labelledby="planner-output-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2
                id="planner-output-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Editable Schedule & Capacity Review
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Urgent &amp; Important tasks are prioritized first within your
                available hours.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runPlanner()}
                disabled={loading || !tasksText.trim() || !workingHours.trim()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
              <CopyButton
                disabled={!hasOutput}
                label="Copy plan"
                getText={buildCopyText}
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-4 animate-pulse" aria-busy="true">
              <div className="h-16 rounded-lg bg-slate-100" />
              <div className="h-56 rounded-lg bg-slate-100" />
              <div className="h-24 rounded-lg bg-slate-100" />
            </div>
          ) : !hasOutput ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-700">
                Your prioritized schedule, conflicts, and assumptions will appear
                here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Enter your tasks on the left or import action items from the
                Meeting Notes Summarizer.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              <div>
                <label
                  htmlFor="plan-summary-edit"
                  className="block text-xs font-medium text-slate-600"
                >
                  Schedule overview (editable)
                </label>
                <textarea
                  id="plan-summary-edit"
                  rows={2}
                  value={planSummary}
                  onChange={(e) => setPlanSummary(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Editable Schedule Table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-slate-700">
                    Time blocks ({schedule.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addScheduleBlock}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add block</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                      <tr>
                        <th className="w-24 px-2.5 py-2.5">Day / Slot</th>
                        <th className="w-32 px-2.5 py-2.5">Time Block</th>
                        <th className="px-2.5 py-2.5">Task</th>
                        <th className="w-36 px-2.5 py-2.5">Priority</th>
                        <th className="w-24 px-2.5 py-2.5">Duration</th>
                        <th className="w-10 px-2 py-2.5">
                          <span className="sr-only">Delete</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schedule.map((block) => (
                        <tr key={block.id} className="hover:bg-slate-50/60">
                          <td className="px-1.5 py-2 align-top">
                            <input
                              type="text"
                              aria-label="Day or slot"
                              value={block.dayOrSlot}
                              onChange={(e) =>
                                updateBlock(block.id, 'dayOrSlot', e.target.value)
                              }
                              className="w-full rounded border border-transparent px-1.5 py-1 text-slate-700 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-1.5 py-2 align-top">
                            <input
                              type="text"
                              aria-label="Time block"
                              value={block.timeBlock}
                              onChange={(e) =>
                                updateBlock(block.id, 'timeBlock', e.target.value)
                              }
                              className="w-full rounded border border-transparent px-1.5 py-1 font-mono tabular-nums text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-1.5 py-2 align-top">
                            <input
                              type="text"
                              aria-label="Scheduled task"
                              value={block.task}
                              onChange={(e) =>
                                updateBlock(block.id, 'task', e.target.value)
                              }
                              className="w-full rounded border border-transparent px-1.5 py-1 font-medium text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-1.5 py-2 align-top">
                            <select
                              aria-label="Priority"
                              value={block.priority}
                              onChange={(e) =>
                                updateBlock(block.id, 'priority', e.target.value)
                              }
                              className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-slate-800 focus:border-indigo-500 focus:outline-none"
                            >
                              {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                              {!PRIORITIES.includes(block.priority) && (
                                <option value={block.priority}>
                                  {block.priority}
                                </option>
                              )}
                            </select>
                          </td>
                          <td className="px-1.5 py-2 align-top">
                            <input
                              type="text"
                              aria-label="Estimated duration"
                              value={block.estimatedDuration}
                              onChange={(e) =>
                                updateBlock(
                                  block.id,
                                  'estimatedDuration',
                                  e.target.value,
                                )
                              }
                              className="w-full rounded border border-transparent px-1.5 py-1 font-mono tabular-nums text-slate-700 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-1 py-2 text-center align-top">
                            <button
                              type="button"
                              onClick={() => removeScheduleBlock(block.id)}
                              aria-label="Remove time block"
                              className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Conflicts, Unscheduled & Assumptions */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flagged conflicts ({conflicts.length})</span>
                  </div>
                  {conflicts.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-600">
                      No scheduling conflicts detected within stated working
                      hours.
                    </p>
                  ) : (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-950">
                      {conflicts.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Tasks that could not fit ({unscheduledTasks.length})
                  </p>
                  {unscheduledTasks.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-600">
                      All supplied tasks fit inside the selected horizon.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                      {unscheduledTasks.map((u, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-slate-900">
                            {u.task}
                          </span>{' '}
                          <span className="text-slate-500">— {u.reason}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
                <p className="text-xs font-semibold text-slate-800">
                  Labeled assumptions about duration or availability
                </p>
                {assumptions.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-600">
                    No extra assumptions required.
                  </p>
                ) : (
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {assumptions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleDraftScheduleEmail}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>Draft follow-up email from schedule</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <ResponsibleAiNotice />
    </div>
  );
}
