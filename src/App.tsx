/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import type {
  EmailPrefill,
  PlannerPrefill,
  ToolId,
} from './types/assistant';
import { fetchHealthStatus } from './lib/api';
import { AppShell } from './components/AppShell';
import { DashboardHome } from './components/DashboardHome';
import { EmailGeneratorTool } from './components/tools/EmailGeneratorTool';
import { MeetingSummarizerTool } from './components/tools/MeetingSummarizerTool';
import { TaskPlannerTool } from './components/tools/TaskPlannerTool';
import { ResearchAssistantTool } from './components/tools/ResearchAssistantTool';
import { ChatbotTool } from './components/tools/ChatbotTool';

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>('dashboard');
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [plannerPrefill, setPlannerPrefill] = useState<PlannerPrefill | null>(
    null,
  );
  const [emailPrefill, setEmailPrefill] = useState<EmailPrefill | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchHealthStatus()
      .then((status) => {
        if (mounted) {
          setAiConfigured(status.aiConfigured);
        }
      })
      .catch(() => {
        if (mounted) {
          setAiConfigured(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSendToPlanner = useCallback((prefill: PlannerPrefill) => {
    setPlannerPrefill(prefill);
    setActiveTool('planner');
  }, []);

  const handleDraftFollowUpEmail = useCallback((prefill: EmailPrefill) => {
    setEmailPrefill(prefill);
    setActiveTool('email');
  }, []);

  const consumePlannerPrefill = useCallback(() => {
    setPlannerPrefill(null);
  }, []);

  const consumeEmailPrefill = useCallback(() => {
    setEmailPrefill(null);
  }, []);

  return (
    <AppShell
      activeTool={activeTool}
      onSelectTool={setActiveTool}
      aiConfigured={aiConfigured}
    >
      {activeTool === 'dashboard' && (
        <DashboardHome onSelectTool={setActiveTool} />
      )}
      {activeTool === 'email' && (
        <EmailGeneratorTool
          prefill={emailPrefill}
          onConsumePrefill={consumeEmailPrefill}
        />
      )}
      {activeTool === 'meeting' && (
        <MeetingSummarizerTool
          onSendToPlanner={handleSendToPlanner}
          onDraftFollowUpEmail={handleDraftFollowUpEmail}
        />
      )}
      {activeTool === 'planner' && (
        <TaskPlannerTool
          prefill={plannerPrefill}
          onConsumePrefill={consumePlannerPrefill}
          onDraftFollowUpEmail={handleDraftFollowUpEmail}
        />
      )}
      {activeTool === 'research' && <ResearchAssistantTool />}
      {activeTool === 'chat' && <ChatbotTool />}
    </AppShell>
  );
}
