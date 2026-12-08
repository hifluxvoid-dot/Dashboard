import type {
  EmailInput,
  MeetingInput,
  PlannerInput,
  ResearchInput,
} from '../types/assistant';

export const EMAIL_EXAMPLE: EmailInput = {
  recipient: 'Client Onboarding Steering Committee',
  purpose:
    'Share Q3 portal rollout update, confirm pilot launch readiness, and request sign-off on training dates.',
  keyPoints: [
    '- Pilot rollout with 3 regional partner offices is on track for Monday, October 14.',
    '- Single sign-on testing passed all security checks on Tuesday.',
    '- Support desk hours will expand to 08:00-18:00 during launch week.',
    '- Need committee approval on the two proposed staff training dates by Thursday at 15:00.',
  ].join('\n'),
  tone: 'Formal',
};

export const MEETING_EXAMPLE: MeetingInput = {
  notes: `Weekly Operations & Client Portal Sync — Sample Fictional Transcript
Date: Tuesday, October 8
Attendees: Thabo Mokoena (Operations Lead), Priya Naidoo (Product Manager), Claire Hendricks (Support Lead)

Thabo opened the meeting with a status check on the Q3 Client Portal rollout. Single sign-on verification completed yesterday without blocking defects.

Decisions made:
- Approved launching the pilot with three regional partner offices on Monday, October 14.
- Agreed to extend customer support desk coverage to 08:00-18:00 during launch week.

Discussion & Action Items:
1. Priya will finalize the pilot onboarding checklist and share it with regional leads by Thursday, October 10.
2. Claire needs to schedule two live support-team readiness briefings by Friday morning.
3. Someone must audit the legacy FAQ articles and archive outdated billing screenshots (no owner or date confirmed yet).
4. Thabo will send the steering committee follow-up email requesting training date approval by Thursday at 15:00.
5. Prepare a short post-launch feedback survey for pilot users (no due date agreed yet; Priya to review template).`,
};

export const PLANNER_EXAMPLE: PlannerInput = {
  planType: 'Daily',
  workingHours: '08:30 - 17:00 (with 45 min lunch around 12:30)',
  constraints:
    'Steering committee approval email must go out before 15:00 today. Deep-work tasks are best scheduled in the morning.',
  tasksText: [
    '1. Finalize pilot onboarding checklist for regional leads (Urgent & Important, ~90 mins, due today 13:00)',
    '2. Draft and send steering committee training sign-off email (Urgent & Important, ~30 mins, must finish before 15:00)',
    '3. Run support readiness briefing prep with Claire (Important, ~60 mins)',
    '4. Audit legacy FAQ articles and archive outdated billing screenshots (~90 mins)',
    '5. Review Q4 vendor renewal pricing sheet (Important, ~60 mins)',
    '6. Draft post-launch feedback survey questions (~45 mins)',
    '7. Clear inbox and Slack triage (Standard, ~45 mins)',
    '8. Organize shared operations folder permissions (Low priority, ~60 mins)',
  ].join('\n'),
};

export const RESEARCH_EXAMPLE_ARTICLE: ResearchInput = {
  topicOrQuestion:
    'How can hybrid operations teams reduce meeting overload while keeping cross-team decisions clear?',
  articleText: `Internal Workplace Study Excerpt (Fictional Sample Report — Northbridge Workplace Lab, 2026)

Across 42 mid-sized service organizations surveyed over six months, employees spent an average of 14.5 hours per week in recurring status meetings. Teams reported that 38% of those meetings lacked a written agenda or clear decision owner beforehand.

When 15 pilot teams replaced Monday status check-ins with a structured asynchronous update template (covering blockers, decisions needed, and owner deadlines), recurring meeting hours dropped by 29% within eight weeks. Notably, project delivery timeliness did not decline; instead, teams reported clearer accountability because decisions were documented in writing.

However, the study observed two trade-offs: new hires needed brief live onboarding check-ins during their first 30 days to build rapport, and ambiguous cross-department conflicts still resolved faster in a focused 25-minute live call than in long message threads.`,
};

export const CHAT_STARTER_PROMPTS: Array<{
  title: string;
  prompt: string;
}> = [
  {
    title: 'Structure a difficult update',
    prompt:
      'Help me structure a concise update to my manager explaining that a vendor delay will push our Q3 milestone back by four business days, while proposing two mitigation options.',
  },
  {
    title: 'Run a sharper 30-minute meeting',
    prompt:
      'Give me a practical 30-minute agenda template for a cross-functional project alignment meeting that prevents status-reading and drives clear decisions.',
  },
  {
    title: 'Prioritize an overloaded week',
    prompt:
      'Explain how to apply an impact-vs-urgency framework when every stakeholder marks their request as urgent.',
  },
  {
    title: 'Brainstorm team onboarding',
    prompt:
      'Let us brainstorm a practical first-week onboarding checklist for a new operations coordinator joining a hybrid team.',
  },
];
