import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  FileText,
  LayoutDashboard,
  Mail,
  Menu,
  MessageSquare,
  X,
} from 'lucide-react';
import type { ToolId } from '../types/assistant';
import { StatusFeedback } from './SharedUI';

export interface NavItem {
  id: ToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'email', label: 'Smart Email Generator', icon: Mail },
  { id: 'meeting', label: 'Meeting Notes Summarizer', icon: FileText },
  { id: 'planner', label: 'AI Task Planner', icon: CalendarClock },
  { id: 'research', label: 'AI Research Assistant', icon: BookOpen },
  { id: 'chat', label: 'AI Chatbot', icon: MessageSquare },
];

interface AppShellProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  aiConfigured: boolean | null;
  children: React.ReactNode;
}

export function AppShell({
  activeTool,
  onSelectTool,
  aiConfigured,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTool) ?? NAV_ITEMS[0];

  const handleNavigate = (tool: ToolId) => {
    onSelectTool(tool);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white"
      >
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-left font-display text-sm font-semibold tracking-tight text-slate-900 hover:text-indigo-700"
          >
            AI Workplace Assistant
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTool;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4 text-xs leading-relaxed text-slate-500">
          <p className="font-medium text-slate-700">Session privacy</p>
          <p className="mt-0.5">
            Inputs and chat history stay in your active session only.
          </p>
        </div>
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-display text-sm font-semibold text-slate-900">
                AI Workplace Assistant
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeTool;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
              Session-only workspace · Review outputs before sharing
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                className="hidden text-slate-500 hover:text-slate-900 sm:inline whitespace-nowrap shrink-0"
              >
                Workspace
              </button>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-display font-semibold text-slate-900">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden text-xs text-slate-500 sm:inline whitespace-nowrap">
              CAPACITI AI Skills Acceleration
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {aiConfigured === false && (
            <div className="mb-6">
              <StatusFeedback
                type="warning"
                message="AI service configuration required: GEMINI_API_KEY is not configured on the server. Add it in server secrets to enable live AI generation."
              />
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
