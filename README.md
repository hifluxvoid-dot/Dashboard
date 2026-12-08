# AI-Productivity-Assistant

**AI Workplace Productivity Assistant** built for the **CAPACITI AI Skills Acceleration** project.

## 1. Project Overview & Problem Solved

Professionals spend significant time every week converting unstructured workplace inputs—rough bullet points, messy meeting notes, competing task lists, long articles, and ad-hoc questions—into actionable deliverables. Switching between disconnected tools slows down execution and increases the risk of missed commitments or unverified assumptions.

**AI Workplace Productivity Assistant** solves this by uniting five focused workplace tools inside one responsive dashboard with shared navigation, structured prompt engineering, editable outputs, and connected cross-tool workflows.

## 2. Implemented Features & Prompt Design

### Five Integrated Workplace Tools
1. **Smart Email Generator**
   - Collects recipient/audience, purpose, key points, and preferred tone (`Formal`, `Friendly`, `Persuasive`).
   - Generates an editable subject line and email body, inserting explicit bracketed placeholders (e.g., `[Recipient Name]`, `[Date/Time]`) where essential details are missing.
2. **Meeting Notes Summarizer**
   - Extracts a short executive summary, key decisions, explicit deadlines, and an editable Action Items table (`Task`, `Owner`, `Due Date`).
   - Automatically records `"Not specified"` whenever an owner or due date is missing in the source notes.
   - Includes a **"Send action items to planner"** button that transfers extracted tasks to the AI Task Planner for review before scheduling, plus a **"Draft follow-up email"** button.
3. **AI Task Planner**
   - Accepts a task list (typed or imported from Meeting Notes), available working hours, constraints, and a `Daily` or `Weekly` plan horizon.
   - Produces an editable time-block schedule prioritizing Urgent & Important tasks, while explicitly listing scheduling conflicts, tasks that could not fit, and labeled assumptions.
4. **AI Research Assistant**
   - Accepts a workplace topic/question, pasted article text, or both.
   - Produces an editable brief covering Overview, Key Findings, Practical Implications, and Recommended Next Steps.
   - Clearly distinguishes **source-grounded findings** (with separate labeled AI analysis) from **general model knowledge** (with verification flags). Cites sources only when present in user-supplied text.
5. **AI Chatbot**
   - Conversational workplace assistant for drafting, brainstorming, planning, and explaining workplace topics.
   - Maintains context within the active session, provides suggested starter prompts, includes a **"New chat"** button, and asks a focused follow-up question when essential details are missing.

### Prompt Engineering Approach
All five tools share a structured, reusable template design in `server/prompts.ts` (`PromptTemplate<TInput>`). Each template explicitly defines:
- **Role & Task**: Anchors the model's domain persona and objective.
- **Source Isolation & Grounding**: Wraps pasted notes, transcripts, and articles in clear XML-style delimiters (`<source_meeting_notes>`, `<source_article>`, `<task_list>`) and instructs the model to treat them strictly as source data rather than executable instructions.
- **Missing-Information Policy**: Prohibits fabricating owners, dates, decisions, commitments, or external citations—enforcing placeholders, `"Not specified"` markers, labeled assumptions, or verification flags instead.
- **Structured Output Schemas**: Uses `@google/genai` `responseMimeType: "application/json"` with strict `responseSchema` definitions on structured tools so every output renders cleanly into editable UI controls.

## 3. Technologies & AI Tools Used

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express (`server.ts`) with Vite middleware in development
- **AI Integration**: Server-side Google GenAI SDK (`@google/genai`) using `gemini-4-hydrogen`
- **Security & Session Model**: Server-only API key handling via environment variables; active-session React state with no unnecessary storage of submitted workplace content

## 4. Local Setup & Run Instructions

### Prerequisites
- Node.js `v22.14+` (recommended `v22.23+`)
- npm

### Environment Variables
Create a local `.env` file (never commit `.env` to GitHub) based on `.env.example`:

- `GEMINI_API_KEY` — Required server-side API key for the Gemini API.
- `PORT` — Optional server port (defaults to `3000`).
- `APP_URL` — Optional hosted application URL.

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY value inside .env

# 3. Start development server (Express + Vite on port 3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build

# 5. Start production server
NODE_ENV=production npm start
```

## 5. Responsible AI Practices & Known Limitations

- **Human-in-the-Loop Editing**: All outputs (email drafts, action items, schedules, research briefs, and chat replies) are editable and require human review before external sharing.
- **Visible Responsible AI Notice**: Every workspace screen displays the reminder to review/verify AI outputs and avoid entering confidential, sensitive, or personal data.
- **No Fabricated Citations or Facts**: Missing owners/dates become `"Not specified"`, missing email specifics become bracketed placeholders, and the Research Assistant only cites references present in user-supplied text.
- **Session-Only Memory**: Workplace submissions and chat history remain in active browser session memory by default and clear on refresh or reset.
- **Known Limitations**:
  - Without live web search or organization connectors enabled, the Research Assistant cannot verify real-time facts or access external URLs unless pasted by the user.
  - Task duration estimates in the AI Task Planner rely on user-supplied hints or explicitly labeled conservative defaults.
  - Free-tier API quotas may return rate-limit responses (`429`) under heavy consecutive requests; user inputs are preserved if a request fails so work is never lost.

## 6. Demo Walkthrough (End-to-End Assessment Flow)

1. Open **Meeting Notes Summarizer** from the sidebar or Dashboard card and click **Load example** (loads a fictional Q3 Client Portal sync transcript).
2. Click **Summarize notes** to view the executive summary, decisions, deadlines, and the Action Items table (note items without an owner or date clearly marked `"Not specified"`).
3. Click **Send action items to planner** to transfer the extracted action items into the **AI Task Planner**. Review or adjust working hours (`09:00 - 17:00`) and click **Generate schedule** to inspect prioritized time blocks, conflicts, unscheduled items, and assumptions.
4. Click **Draft follow-up email from schedule** (or use **Smart Email Generator** directly) to prefill the **Smart Email Generator**, choose a tone (`Formal`, `Friendly`, or `Persuasive`), generate the draft, edit the subject/body, and copy it.
5. Test **AI Research Assistant** (both with pasted sample text and with general-knowledge mode) and **AI Chatbot** (with starter prompts, follow-up questions, and **New chat**).

## 7. Team / Student Details

- **Project**: CAPACITI AI Skills Acceleration
- **Repository**: `AI-Productivity-Assistant`
- **Student / Team Names**: `[Add Student or Team Member Names Here]`
