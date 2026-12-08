import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { ResearchOutput } from '../../types/assistant';
import { RESEARCH_EXAMPLE_ARTICLE } from '../../data/examples';
import { generateResearchBrief } from '../../lib/api';
import {
  CopyButton,
  ResponsibleAiNotice,
  StatusFeedback,
  ToolHeader,
} from '../SharedUI';

export function ResearchAssistantTool() {
  const [topicOrQuestion, setTopicOrQuestion] = useState('');
  const [articleText, setArticleText] = useState('');

  const [mode, setMode] = useState<'grounded_in_text' | 'general_knowledge'>(
    'general_knowledge',
  );
  const [modeLabel, setModeLabel] = useState('');
  const [overview, setOverview] = useState('');
  const [keyFindings, setKeyFindings] = useState<string[]>([]);
  const [practicalImplications, setPracticalImplications] = useState<string[]>([]);
  const [recommendedNextSteps, setRecommendedNextSteps] = useState<string[]>([]);
  const [additionalAnalysis, setAdditionalAnalysis] = useState<string[]>([]);
  const [verificationFlags, setVerificationFlags] = useState<string[]>([]);
  const [citedSources, setCitedSources] = useState<string[]>([]);
  const [hasOutput, setHasOutput] = useState(false);

  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const runResearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topicOrQuestion.trim() && !articleText.trim()) {
      setFeedback({
        type: 'error',
        message:
          'Please enter a workplace topic/question or paste article text to analyze.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const result: ResearchOutput = await generateResearchBrief({
        topicOrQuestion,
        articleText,
      });
      setMode(result.mode);
      setModeLabel(result.modeLabel);
      setOverview(result.overview || '');
      setKeyFindings(result.keyFindings || []);
      setPracticalImplications(result.practicalImplications || []);
      setRecommendedNextSteps(result.recommendedNextSteps || []);
      setAdditionalAnalysis(result.additionalAnalysis || []);
      setVerificationFlags(result.verificationFlags || []);
      setCitedSources(result.citedSources || []);
      setHasOutput(true);
      setFeedback({
        type: 'success',
        message:
          result.mode === 'grounded_in_text'
            ? 'Research brief generated from your supplied source text.'
            : 'AI-generated overview created from general knowledge. Review flagged items before use.',
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to generate research brief. Your input has been preserved.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadExample = () => {
    setTopicOrQuestion(RESEARCH_EXAMPLE_ARTICLE.topicOrQuestion);
    setArticleText(RESEARCH_EXAMPLE_ARTICLE.articleText);
    setIsSampleLoaded(true);
    setFeedback({
      type: 'success',
      message:
        'Sample fictional workplace study loaded. Click "Generate brief" to analyze, or clear the article box to test general-knowledge mode.',
    });
  };

  const handleReset = () => {
    setTopicOrQuestion('');
    setArticleText('');
    setMode('general_knowledge');
    setModeLabel('');
    setOverview('');
    setKeyFindings([]);
    setPracticalImplications([]);
    setRecommendedNextSteps([]);
    setAdditionalAnalysis([]);
    setVerificationFlags([]);
    setCitedSources([]);
    setHasOutput(false);
    setIsSampleLoaded(false);
    setFeedback(null);
  };

  const buildCopyText = () => {
    const sections = [
      `SOURCE MODE: ${modeLabel}`,
      `BRIEF OVERVIEW\n${overview}`,
      `KEY FINDINGS\n${keyFindings.map((f) => `- ${f}`).join('\n')}`,
      `PRACTICAL IMPLICATIONS\n${practicalImplications.map((p) => `- ${p}`).join('\n')}`,
      `RECOMMENDED NEXT STEPS\n${recommendedNextSteps.map((s) => `- ${s}`).join('\n')}`,
      additionalAnalysis.length
        ? `ADDITIONAL AI ANALYSIS\n${additionalAnalysis.map((a) => `- ${a}`).join('\n')}`
        : '',
      verificationFlags.length
        ? `FACTS TO VERIFY\n${verificationFlags.map((v) => `- ${v}`).join('\n')}`
        : '',
      citedSources.length
        ? `SOURCES REFERENCED IN SUPPLIED TEXT\n${citedSources.map((s) => `- ${s}`).join('\n')}`
        : 'SOURCES: No external citations accessed.',
    ].filter(Boolean);
    return sections.join('\n\n');
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        title="AI Research Assistant"
        description="Analyze a pasted article or explore a workplace question with clear separation between source-grounded findings and general AI analysis."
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
          aria-labelledby="research-input-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            id="research-input-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Topic or Source Material
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Provide a topic/question, paste article text, or both. Sources are
            cited only when present in your supplied text.
          </p>

          <form onSubmit={runResearch} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="research-topic"
                className="block text-sm font-medium text-slate-800"
              >
                Topic or workplace question
              </label>
              <input
                id="research-topic"
                type="text"
                value={topicOrQuestion}
                onChange={(e) => setTopicOrQuestion(e.target.value)}
                placeholder="e.g., How can hybrid teams reduce meeting overload?"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="research-article"
                  className="block text-sm font-medium text-slate-800"
                >
                  Pasted article or document text (optional)
                </label>
                {articleText && (
                  <button
                    type="button"
                    onClick={() => setArticleText('')}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Clear text
                  </button>
                )}
              </div>
              <textarea
                id="research-article"
                rows={10}
                value={articleText}
                onChange={(e) => setArticleText(e.target.value)}
                placeholder="Paste an article, report excerpt, or policy draft to ground the brief in your source..."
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
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate research brief</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Output Column */}
        <section
          aria-labelledby="research-output-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2
                id="research-output-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Editable Research Brief
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Edit any section directly before sharing with colleagues.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runResearch()}
                disabled={loading || (!topicOrQuestion.trim() && !articleText.trim())}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
              <CopyButton
                disabled={!hasOutput}
                label="Copy brief"
                getText={buildCopyText}
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-4 animate-pulse" aria-busy="true">
              <div className="h-12 rounded-lg bg-slate-100" />
              <div className="h-24 rounded-lg bg-slate-100" />
              <div className="h-36 rounded-lg bg-slate-100" />
            </div>
          ) : !hasOutput ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-700">
                Your structured research brief will appear here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Enter a topic or paste source text on the left, or click
                &ldquo;Load example&rdquo; to test source-grounded analysis.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Source / Grounding Mode Banner */}
              <div
                className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs ${
                  mode === 'grounded_in_text'
                    ? 'border-indigo-200 bg-indigo-50/60 text-indigo-900'
                    : 'border-amber-200 bg-amber-50/70 text-amber-950'
                }`}
              >
                {mode === 'grounded_in_text' ? (
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold">{modeLabel}</p>
                  <p className="mt-0.5 opacity-90">
                    {mode === 'grounded_in_text'
                      ? 'Overview and key findings are grounded in your supplied text. Broader AI commentary is separated below.'
                      : 'No source article was supplied. Treat this as an AI-generated overview and verify flagged claims independently.'}
                  </p>
                </div>
              </div>

              {/* Overview */}
              <div>
                <label
                  htmlFor="research-overview-edit"
                  className="block text-xs font-medium text-slate-600"
                >
                  Brief overview (editable)
                </label>
                <textarea
                  id="research-overview-edit"
                  rows={3}
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Key Findings */}
              <div>
                <label
                  htmlFor="research-findings-edit"
                  className="block text-xs font-medium text-slate-600"
                >
                  Key findings (one per line, editable)
                </label>
                <textarea
                  id="research-findings-edit"
                  rows={4}
                  value={keyFindings.join('\n')}
                  onChange={(e) =>
                    setKeyFindings(
                      e.target.value
                        .split('\n')
                        .map((l) => l.replace(/^[-•]\s*/, '')),
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="research-implications-edit"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Practical implications (editable)
                  </label>
                  <textarea
                    id="research-implications-edit"
                    rows={4}
                    value={practicalImplications.join('\n')}
                    onChange={(e) =>
                      setPracticalImplications(
                        e.target.value
                          .split('\n')
                          .map((l) => l.replace(/^[-•]\s*/, '')),
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="research-nextsteps-edit"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Recommended next steps (editable)
                  </label>
                  <textarea
                    id="research-nextsteps-edit"
                    rows={4}
                    value={recommendedNextSteps.join('\n')}
                    onChange={(e) =>
                      setRecommendedNextSteps(
                        e.target.value
                          .split('\n')
                          .map((l) => l.replace(/^[-•]\s*/, '')),
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {additionalAnalysis.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Additional AI analysis (beyond supplied text)
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {additionalAnalysis.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {verificationFlags.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
                  <p className="text-xs font-semibold text-amber-900">
                    Facts & claims flagged for verification
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-amber-950">
                    {verificationFlags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Sources: </span>
                {citedSources.length > 0 ? (
                  <span>{citedSources.join(' · ')}</span>
                ) : (
                  <span>
                    No external citations available. Only user-supplied source
                    references are cited.
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <ResponsibleAiNotice />
    </div>
  );
}
