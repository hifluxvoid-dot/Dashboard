import React, { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { EmailInput, EmailOutput, EmailPrefill, EmailTone } from '../../types/assistant';
import { EMAIL_EXAMPLE } from '../../data/examples';
import { generateEmail } from '../../lib/api';
import {
  CopyButton,
  ResponsibleAiNotice,
  StatusFeedback,
  ToolHeader,
} from '../SharedUI';

const TONES: EmailTone[] = ['Formal', 'Friendly', 'Persuasive'];

interface EmailGeneratorToolProps {
  prefill: EmailPrefill | null;
  onConsumePrefill: () => void;
}

export function EmailGeneratorTool({
  prefill,
  onConsumePrefill,
}: EmailGeneratorToolProps) {
  const [recipient, setRecipient] = useState('');
  const [purpose, setPurpose] = useState('');
  const [keyPoints, setKeyPoints] = useState('');
  const [tone, setTone] = useState<EmailTone>('Formal');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [placeholdersUsed, setPlaceholdersUsed] = useState<string[]>([]);
  const [hasOutput, setHasOutput] = useState(false);

  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [prefillNotice, setPrefillNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (prefill) {
      setRecipient(prefill.recipient);
      setPurpose(prefill.purpose);
      setKeyPoints(prefill.keyPoints);
      setTone(prefill.tone);
      setIsSampleLoaded(false);
      setPrefillNotice(
        `Prefilled from ${prefill.sourceLabel}. Review the details and generate your email draft.`,
      );
      setFeedback(null);
      onConsumePrefill();
    }
  }, [prefill, onConsumePrefill]);

  const validate = (): EmailInput | null => {
    if (!recipient.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please specify the recipient or audience before generating.',
      });
      return null;
    }
    if (!purpose.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please enter the purpose of the email.',
      });
      return null;
    }
    if (!keyPoints.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please include at least one key point or commitment.',
      });
      return null;
    }
    return { recipient, purpose, keyPoints, tone };
  };

  const runGeneration = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const valid = validate();
    if (!valid) return;

    setLoading(true);
    setFeedback(null);
    try {
      const result: EmailOutput = await generateEmail(valid);
      setSubject(result.subject);
      setBody(result.body);
      setPlaceholdersUsed(result.placeholdersUsed || []);
      setHasOutput(true);
      setFeedback({
        type: 'success',
        message:
          'Email draft generated. Edit the subject or body below before copying.',
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to generate email draft. Please try again.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadExample = () => {
    setRecipient(EMAIL_EXAMPLE.recipient);
    setPurpose(EMAIL_EXAMPLE.purpose);
    setKeyPoints(EMAIL_EXAMPLE.keyPoints);
    setTone(EMAIL_EXAMPLE.tone);
    setIsSampleLoaded(true);
    setPrefillNotice(null);
    setFeedback({
      type: 'success',
      message: 'Sample workplace scenario loaded. Click "Generate email" to test.',
    });
  };

  const handleReset = () => {
    setRecipient('');
    setPurpose('');
    setKeyPoints('');
    setTone('Formal');
    setSubject('');
    setBody('');
    setPlaceholdersUsed([]);
    setHasOutput(false);
    setIsSampleLoaded(false);
    setPrefillNotice(null);
    setFeedback(null);
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        title="Smart Email Generator"
        description="Draft clear workplace emails from your audience, purpose, and key points while preserving facts and flagging missing details with placeholders."
        isSampleLoaded={isSampleLoaded}
        onLoadExample={handleLoadExample}
        onReset={handleReset}
      />

      {prefillNotice && (
        <StatusFeedback
          type="warning"
          message={prefillNotice}
          onDismiss={() => setPrefillNotice(null)}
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
          aria-labelledby="email-input-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            id="email-input-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Email Brief
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Supply the key facts and commitments. Missing details will become
            bracketed placeholders.
          </p>

          <form onSubmit={runGeneration} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="email-recipient"
                className="block text-sm font-medium text-slate-800"
              >
                Recipient or audience <span className="text-red-600">*</span>
              </label>
              <input
                id="email-recipient"
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g., Regional Operations Leads or Client Steering Committee"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="email-purpose"
                className="block text-sm font-medium text-slate-800"
              >
                Purpose <span className="text-red-600">*</span>
              </label>
              <input
                id="email-purpose"
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g., Share pilot readiness update and request training sign-off"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800">
                Preferred tone <span className="text-red-600">*</span>
              </span>
              <div
                role="group"
                aria-label="Preferred email tone"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
              >
                {TONES.map((option) => {
                  const selected = tone === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setTone(option)}
                      aria-pressed={selected}
                      className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="email-keypoints"
                className="block text-sm font-medium text-slate-800"
              >
                Key points & commitments <span className="text-red-600">*</span>
              </label>
              <textarea
                id="email-keypoints"
                rows={6}
                value={keyPoints}
                onChange={(e) => setKeyPoints(e.target.value)}
                placeholder="List the facts, dates, decisions, or requests that must appear in the email..."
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
                  <span>Generating draft...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate email</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Output Column */}
        <section
          aria-labelledby="email-output-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2
                id="email-output-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Editable Email Draft
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Review placeholders and edit directly before sending.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runGeneration()}
                disabled={loading || !recipient.trim() || !purpose.trim() || !keyPoints.trim()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
              <CopyButton
                disabled={!hasOutput && !subject && !body}
                label="Copy email"
                getText={() =>
                  subject ? `Subject: ${subject}\n\n${body}` : body
                }
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-4 animate-pulse" aria-busy="true">
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-64 rounded-lg bg-slate-100" />
            </div>
          ) : !hasOutput && !subject && !body ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                Your generated subject line and email body will appear here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Complete the brief on the left or click &ldquo;Load example&rdquo; to
                test with sample workplace data.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="output-subject"
                  className="block text-xs font-medium text-slate-600"
                >
                  Subject line (editable)
                </label>
                <input
                  id="output-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="output-body"
                  className="block text-xs font-medium text-slate-600"
                >
                  Email body (editable)
                </label>
                <textarea
                  id="output-body"
                  rows={12}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {placeholdersUsed.length > 0 && (
                <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">
                    Placeholders to fill before sending:{' '}
                  </span>
                  <span className="font-mono text-indigo-700">
                    {placeholdersUsed.join(' · ')}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <ResponsibleAiNotice />
    </div>
  );
}
