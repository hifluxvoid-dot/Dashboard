import React, { useRef, useState } from 'react';
import {
  Check,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Send,
} from 'lucide-react';
import type { ChatTurn } from '../../types/assistant';
import { CHAT_STARTER_PROMPTS } from '../../data/examples';
import { sendChatMessages } from '../../lib/api';
import {
  CopyButton,
  ResponsibleAiNotice,
  StatusFeedback,
} from '../SharedUI';

export function ChatbotTool() {
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [draftInput, setDraftInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    window.setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const submitMessage = async (textToSend?: string) => {
    const cleanText = (textToSend ?? draftInput).trim();
    if (!cleanText || loading) {
      if (!cleanText) {
        setFeedback({
          type: 'error',
          message: 'Please enter a message or pick a starter prompt.',
        });
      }
      return;
    }

    const userTurn: ChatTurn = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: cleanText,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    if (!textToSend) {
      setDraftInput('');
    }
    setFeedback(null);
    setLoading(true);
    scrollToBottom();

    try {
      const { reply } = await sendChatMessages(
        nextHistory.map((m) => ({ role: m.role, content: m.content })),
      );
      const assistantTurn: ChatTurn = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, assistantTurn]);
      scrollToBottom();
    } catch (err: unknown) {
      // Preserve user's message in composer if sending failed
      setMessages(messages);
      if (!textToSend) {
        setDraftInput(cleanText);
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to get a response. Your message was preserved.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateLast = async () => {
    if (loading || messages.length === 0) return;
    const lastUserIdx = [...messages]
      .reverse()
      .findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;

    const targetIndex = messages.length - 1 - lastUserIdx;
    const contextUpToLastUser = messages.slice(0, targetIndex + 1);

    setLoading(true);
    setFeedback(null);
    try {
      const { reply } = await sendChatMessages(
        contextUpToLastUser.map((m) => ({ role: m.role, content: m.content })),
      );
      const regeneratedTurn: ChatTurn = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages([...contextUpToLastUser, regeneratedTurn]);
      scrollToBottom();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to regenerate response.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setDraftInput('');
    setEditingId(null);
    setEditingText('');
    setFeedback(null);
  };

  const saveEdit = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, content: editingText } : m)),
    );
    setEditingId(null);
    setEditingText('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            AI Chatbot
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
            Conversational workplace assistant for drafting, brainstorming,
            planning, and explaining workplace topics within your active session.
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New chat</span>
        </button>
      </div>

      {feedback && (
        <StatusFeedback
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Starter Prompts / Session Guide */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Suggested starter prompts
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Sample workplace prompts to start quickly. The assistant keeps
            active conversation context and asks a focused follow-up question
            when key details are missing.
          </p>

          <div className="mt-4 space-y-2.5">
            {CHAT_STARTER_PROMPTS.map((starter) => (
              <button
                key={starter.title}
                type="button"
                disabled={loading}
                onClick={() => submitMessage(starter.prompt)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-50"
              >
                <p className="text-xs font-semibold text-slate-900">
                  {starter.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {starter.prompt}
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Active Conversation Panel */}
        <section
          aria-label="Active chat conversation"
          className="flex min-h-[520px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <span className="text-xs font-medium text-slate-600">
              Active session ·{' '}
              <span className="font-mono tabular-nums">
                {messages.length} message{messages.length === 1 ? '' : 's'}
              </span>
            </span>

            {messages.some((m) => m.role === 'assistant') && (
              <button
                type="button"
                onClick={handleRegenerateLast}
                disabled={loading}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Regenerate last reply</span>
              </button>
            )}
          </div>

          {/* Messages List */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[460px]">
            {messages.length === 0 ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Start a workplace conversation
                </p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                  Ask for help drafting an update, planning a workshop, solving
                  a team bottleneck, or pick a suggested starter prompt on the
                  left.
                </p>
              </div>
            ) : (
              messages.map((turn) => {
                const isUser = turn.role === 'user';
                const isEditing = editingId === turn.id;
                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                        isUser
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[11px] opacity-80">
                        <span className="font-semibold">
                          {isUser ? 'You' : 'Workplace Assistant'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {turn.timestamp}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="mt-2 space-y-2">
                          <textarea
                            rows={5}
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full min-w-[260px] rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none sm:min-w-[420px]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(turn.id)}
                              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Save edit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{turn.content}</div>
                      )}
                    </div>

                    {!isUser && !isEditing && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <CopyButton
                          label="Copy reply"
                          getText={() => turn.content}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(turn.id);
                            setEditingText(turn.content);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-start">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Message Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMessage();
            }}
            className="border-t border-slate-200 p-4"
          >
            <label htmlFor="chat-composer" className="sr-only">
              Message the workplace assistant
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <textarea
                id="chat-composer"
                rows={2}
                value={draftInput}
                onChange={(e) => setDraftInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitMessage();
                  }
                }}
                placeholder="Ask a workplace question, paste rough ideas to draft, or brainstorm... (Enter to send, Shift+Enter for new line)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      <ResponsibleAiNotice />
    </div>
  );
}
