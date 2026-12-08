import React, { useState } from 'react';
import {
  ArrowRight,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ActionItem,
  EmailPrefill,
  MeetingOutput,
  PlannerPrefill,
} from '../../types/assistant';
import { MEETING_EXAMPLE } from '../../data/examples';
import { summarizeMeeting } from '../../lib/api';
import {
  CopyButton,
  ResponsibleAiNotice,
  StatusFeedback,
  ToolHeader,
} from '../SharedUI';

interface MeetingSummarizerToolProps {
  onSendToPlanner: (prefill: PlannerPrefill) => void;
  onDraftFollowUpEmail: (prefill: EmailPrefill) => void;
}

export function MeetingSummarizerTool({
  onSendToPlanner,
  onDraftFollowUpEmail,
}: MeetingSummarizerToolProps) {
  const [notes, setNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [keyDecisions, setKeyDecisions] = useState<string[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [deadlines, setDeadlines] = useState<string[]>([]);
  const [hasOutput, setHasOutput] = useState(false);

  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const runSummarize = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!notes.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please paste meeting notes or a transcript before summarizing.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const result: MeetingOutput = await summarizeMeeting({ notes });
      setSummary(result.summary);
      setKeyDecisions(result.keyDecisions || []);
      setActionItems(result.actionItems || []);
      setDeadlines(result.deadlines || []);
      setHasOutput(true);
      setFeedback({
        type: 'success',
        message:
          'Meeting summary and action items extracted. You can edit any field or send action items to the Task Planner.',
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to summarize meeting notes. Your input has been preserved.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadExample = () => {
    setNotes(MEETING_EXAMPLE.notes);
    setIsSampleLoaded(true);
    setFeedback({
      type: 'success',
      message:
        'Sample fictional meeting transcript loaded. Click "Summarize notes" to extract decisions and action items.',
    });
  };

  const handleReset = () => {
    setNotes('');
    setSummary('');
    setKeyDecisions([]);
    setActionItems([]);
    setDeadlines([]);
    setHasOutput(false);
    setIsSampleLoaded(false);
    setFeedback(null);
  };

  const updateActionItem = (
    id: string,
    field: keyof Omit<ActionItem, 'id'>,
    value: string,
  ) => {
    setActionItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const addActionItemRow = () => {
    setActionItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        task: '',
        owner: 'Not specified',
        dueDate: 'Not specified',
      },
    ]);
  };

  const removeActionItemRow = (id: string) => {
    setActionItems((prev) => prev.filter((item) => item.id !== id));
  };

  const buildCopyText = () => {
    const sections = [
      `MEETING SUMMARY\n${summary}`,
      `KEY DECISIONS\n${keyDecisions.length ? keyDecisions.map((d) => `- ${d}`).join('\n') : '- None recorded'}`,
      `ACTION ITEMS\n${
        actionItems.length
          ? actionItems
              .map(
                (a, idx) =>
                  `${idx + 1}. ${a.task} | Owner: ${a.owner || 'Not specified'} | Due: ${a.dueDate || 'Not specified'}`,
              )
              .join('\n')
          : '- None recorded'
      }`,
      `DEADLINES\n${deadlines.length ? deadlines.map((d) => `- ${d}`).join('\n') : '- None specified'}`,
    ];
    return sections.join('\n\n');
  };

  const handleSendToPlanner = () => {
    onSendToPlanner({
      sourceLabel: 'Meeting Notes Summarizer',
      actionItems: actionItems.filter((a) => a.task.trim().length > 0),
      deadlines,
      summaryContext: summary,
    });
  };

  const handleDraftFollowUpEmail = () => {
    const keyPointsLines = [
      summary ? `Summary: ${summary}` : '',
      keyDecisions.length
        ? `Key decisions:\n${keyDecisions.map((d) => `- ${d}`).join('\n')}`
        : '',
      actionItems.length
        ? `Action items:\n${actionItems
            .map(
              (a) =>
                `- ${a.task} (Owner: ${a.owner || 'Not specified'}, Due: ${a.dueDate || 'Not specified'})`,
            )
            .join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    onDraftFollowUpEmail({
      sourceLabel: 'Meeting Notes Summarizer',
      recipient: 'Meeting attendees and stakeholders',
      purpose: 'Share meeting summary, confirmed decisions, and next action items',
      keyPoints: keyPointsLines,
      tone: 'Formal',
    });
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        title="Meeting Notes Summarizer"
        description="Paste raw meeting notes or a transcript to extract a concise summary, key decisions, deadlines, and an editable action items table."
        isSampleLoaded={isSampleLoaded}
        onLoadExample={handleLoadExample}
        onReset={handleReset}
      />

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
          aria-labelledby="meeting-input-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            id="meeting-input-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Meeting Notes or Transcript
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Missing owners or due dates are automatically marked as &ldquo;Not
            specified&rdquo; rather than guessed.
          </p>

          <form onSubmit={runSummarize} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="meeting-notes-input"
                className="block text-sm font-medium text-slate-800"
              >
                Source notes <span className="text-red-600">*</span>
              </label>
              <textarea
                id="meeting-notes-input"
                rows={13}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Paste your raw meeting notes, bullet points, or transcript here..."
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
                  <span>Summarizing notes...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Summarize notes</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Output Column */}
        <section
          aria-labelledby="meeting-output-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2
                id="meeting-output-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Editable Summary & Action Items
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Verify owners and dates before sending tasks to your planner.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runSummarize()}
                disabled={loading || !notes.trim()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
              <CopyButton
                disabled={!hasOutput}
                label="Copy summary"
                getText={buildCopyText}
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-4 animate-pulse" aria-busy="true">
              <div className="h-20 rounded-lg bg-slate-100" />
              <div className="h-24 rounded-lg bg-slate-100" />
              <div className="h-44 rounded-lg bg-slate-100" />
            </div>
          ) : !hasOutput ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-700">
                Extracted summary, decisions, and action table will appear here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Paste meeting notes on the left or click &ldquo;Load example&rdquo; to
                run the sample workflow.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Summary */}
              <div>
                <label
                  htmlFor="meeting-summary-edit"
                  className="block text-xs font-medium text-slate-600"
                >
                  Short summary (editable)
                </label>
                <textarea
                  id="meeting-summary-edit"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Key Decisions & Deadlines */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="meeting-decisions-edit"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Key decisions (one per line, editable)
                  </label>
                  <textarea
                    id="meeting-decisions-edit"
                    rows={4}
                    value={keyDecisions.join('\n')}
                    onChange={(e) =>
                      setKeyDecisions(
                        e.target.value
                          .split('\n')
                          .map((line) => line.replace(/^[-•]\s*/, '')),
                      )
                    }
                    placeholder="No explicit decisions recorded"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="meeting-deadlines-edit"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Deadlines & milestones (one per line, editable)
                  </label>
                  <textarea
                    id="meeting-deadlines-edit"
                    rows={4}
                    value={deadlines.join('\n')}
                    onChange={(e) =>
                      setDeadlines(
                        e.target.value
                          .split('\n')
                          .map((line) => line.replace(/^[-•]\s*/, '')),
                      )
                    }
                    placeholder="No explicit deadlines recorded"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Action Items Table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-slate-700">
                    Action items ({actionItems.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addActionItemRow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add row</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5">Task</th>
                        <th className="w-36 px-3 py-2.5">Owner</th>
                        <th className="w-36 px-3 py-2.5">Due Date</th>
                        <th className="w-10 px-2 py-2.5">
                          <span className="sr-only">Remove</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {actionItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-3 py-4 text-center text-xs text-slate-500"
                          >
                            No action items extracted from the notes.
                          </td>
                        </tr>
                      ) : (
                        actionItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/60">
                            <td className="px-2 py-2 align-top">
                              <input
                                type="text"
                                aria-label="Action item task"
                                value={item.task}
                                onChange={(e) =>
                                  updateActionItem(item.id, 'task', e.target.value)
                                }
                                className="w-full rounded border border-transparent px-2 py-1 text-xs text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="px-2 py-2 align-top">
                              <input
                                type="text"
                                aria-label="Action item owner"
                                value={item.owner}
                                onChange={(e) =>
                                  updateActionItem(item.id, 'owner', e.target.value)
                                }
                                className={`w-full rounded border border-transparent px-2 py-1 text-xs hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none ${
                                  item.owner === 'Not specified'
                                    ? 'text-slate-500 italic'
                                    : 'text-slate-900'
                                }`}
                              />
                            </td>
                            <td className="px-2 py-2 align-top">
                              <input
                                type="text"
                                aria-label="Action item due date"
                                value={item.dueDate}
                                onChange={(e) =>
                                  updateActionItem(item.id, 'dueDate', e.target.value)
                                }
                                className={`w-full rounded border border-transparent px-2 py-1 text-xs font-mono tabular-nums hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none ${
                                  item.dueDate === 'Not specified'
                                    ? 'text-slate-500 italic'
                                    : 'text-slate-900'
                                }`}
                              />
                            </td>
                            <td className="px-1.5 py-2 text-center align-top">
                              <button
                                type="button"
                                onClick={() => removeActionItemRow(item.id)}
                                aria-label="Delete action item"
                                className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cross-tool workflow actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleDraftFollowUpEmail}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>Draft follow-up email</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendToPlanner}
                  disabled={actionItems.length === 0}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  <span>Send action items to planner</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
