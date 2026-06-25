# B2B Prospect Enrichment & Filtering Agent

A starter agentic system for enriching and filtering B2B prospect data using a LangGraph-inspired tool orchestration model.

## What is included

- `src/index.ts`: entrypoint for running the agent.
- `src/agent.ts`: orchestrates discovery, enrichment, filtering, and summary tools.
- `src/langgraph.ts`: lightweight LangGraph-inspired orchestrator.
- `src/data-sources.ts`: sample prospect discovery, firmographic enrichment, and technographic enrichment.
- `src/connectors.ts`: pluggable API connectors for real B2B data providers (Apollo, Hunter, Clearbit, Stackshare, G2).
- `src/llm.ts`: OpenAI client + mock fallback for LLM planner support.
- `src/planner.ts`: LLM-driven tool selection.
- TypeScript, ESLint, and package configuration.

## Connectors

The system supports pluggable connectors for B2B data:

### Discovery (Find prospects)
- **Apollo.io** — Company database with 250M+ prospects
- Fallback: Sample mock data

### Firmographic Enrichment (Company data)
- **Clearbit** — Company intelligence and enrichment
- **Hunter.io** — Domain search and verification
- Fallback: Mock company profiles

### Technographic Enrichment (Tech stack)
- **Stackshare** — Product and tech stack intelligence
- **G2 Crowd** — Product usage signals
- Fallback: Mock tech stacks

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

3. (Optional) Add API keys for connectors:
   ```
   APOLLO_API_KEY=your-key
   CLEARBIT_API_KEY=your-key
   STACKSHARE_API_KEY=your-key
   ```

4. Build:
   ```bash
   npm run build
   ```

5. Run in development mode:
   ```bash
   npm run dev
   ```

6. Run the compiled agent:
   ```bash
   npm run start
   ```

## Environment

Configure the agent using environment variables in a `.env` file:

- `TARGET_INDUSTRIES` - comma-separated industry list (default: "SaaS,FinTech")
- `REQUIRED_TECHNOLOGIES` - comma-separated required tech stack (default: "Salesforce")
- `MIN_REVENUE` - minimum numeric revenue threshold (default: 20)
- `PREFERRED_LOCATION` - location filter string (default: "New York")
- `OPENAI_API_KEY` - optional OpenAI API key for planner-driven tool selection
- `USE_CONNECTORS` - set to "true" to enable real API connectors (default: "false")
- `APOLLO_API_KEY` - Apollo.io key for prospect discovery
- `CLEARBIT_API_KEY` - Clearbit key for firmographic enrichment
- `HUNTER_API_KEY` - Hunter.io key for domain enrichment
- `STACKSHARE_API_KEY` - Stackshare key for tech stack data
- `G2_API_KEY` - G2 key for product usage signals

## Architecture

```
Discovery Tool
  ├─→ Apollo (connector)
  └─→ Mock data (fallback)
     ↓
Firmographic Enrichment
  ├─→ Clearbit (connector)
  ├─→ Hunter (connector)
  └─→ Mock data (fallback)
     ↓
Technographic Enrichment
  ├─→ Stackshare (connector)
  ├─→ G2 (connector)
  └─→ Mock data (fallback)
     ↓
Filtering & Scoring
     ↓
Summary & Output
```

The agent uses a **planner** to determine tool execution order. When `OPENAI_API_KEY` is set, the planner uses GPT to route workflows. Otherwise, it falls back to a linear default pipeline.

## Next steps

- Wire up real API keys to connectors for production-grade enrichment
- Add scoring engine to rank prospects by fit
- Implement persistence (PostgreSQL, DuckDB) for results
- Add CRM sync (Salesforce, HubSpot) for lead creation
- Build notification/alert system for hot prospects
