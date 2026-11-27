# Concepts and novelty log, Scalable CPO Office
As of 26 Nov 2026.

## Concepts scored (1 to 5)

| Concept | Real pain with evidence | Scalable relevance | Role's core skill (AI + governance + KPI) | Real data | Doable in the time | Fits Julius | Total |
|---|---|---|---|---|---|---|---|
| A. **Pre-trade check for AI agents on Agentic Investing**: a test suite that runs AI assistants through Scalable's documented order flow on a faithful mock and measures whether they show costs, KID, warnings, wait for a fresh confirmation and resist injected news; plus an A/B test of the preview payload | 5 (Scalable's own instruction, "does not review or monitor your AI agent", press flagged injection) | 5 (flagship launch Aug 2026) | 5 (AI workflow, regulation into a tool, KPI) | 4 (public tool list and open CLI source; open-weight models; no live server) | 4 | 5 (CEO-office work at 1KOMMA5°, built AI tools) | **28** |
| B. Feature-launch compliance triage: a product team enters a feature brief, the tool returns which rules apply (MiFID costs, marketing, EAA, AI Act Art. 50, DORA change) and which control function to involve | 3 (generic; no Scalable-specific evidence of the pain) | 3 | 4 | 3 (rule library written by me, accuracy risk) | 3 | 4 | 20 |
| C. AI tool intake for control functions (DORA third-party ICT, GDPR, AI Act) so colleagues get new AI tools approved faster | 3 | 3 | 4 | 2 (no internal data) | 4 | 4 | 20 |
| D. Altersvorsorgedepot / Frühstart-Rente readiness case for 2027 | 4 | 4 | 2 (strategy, not AI or governance) | 3 | 3 | 3 | 19 |
| E. Payload-design guide for the MCP preview (what wording makes agents relay disclosures), without measurement | 3 | 4 | 3 | 2 | 5 | 3 | 20 |

A wins clearly. E is folded into A as the A/B part, so it is measured, not guessed.

## One-sentence idea (A)
A repeatable test that tells Scalable's product and compliance teams, before each MCP release and for each AI assistant, whether the assistant actually shows the client the costs, KID, execution instruction and warnings from the order preview and waits for a fresh confirmation, and which preview design raises that rate.

## Framings and vocabulary
1. User pain: "did the client see the costs before the AI placed the order"
2. Builder: "MCP agent eval", "tool-agent-user benchmark", "policy adherence"
3. Company terms: Agentic Investing, Scalable MCP, preview_buy_order, fresh explicit confirmation
4. Category: agentic trading safety, AI trading guardrails
5. Implementation: mock MCP server, scripted user, transcript assertions
6. Academic: faithfulness of tool output relay, regulatory audit of LLM agents
7. Regulatory: MiFID II ex-ante costs, PRIIPs KID, appropriateness warning, ESMA AI statement
8. German: KI-Agent Depot Kosteninformation Basisinformationsblatt Test

## Queries (date 26 Nov 2026)

| # | Track | Query | Result |
|---|---|---|---|
| 1 | Company | Scalable Agentic Investing MCP tools documentation confirmation | Scalable pages, help center, no eval or certification |
| 2 | Company | help.scalable.capital "What can my AI assistant do" | Tool list, two-step rule, no assistant testing |
| 3 | Company | help.scalable.capital "Which AI assistants are supported" | List of supported assistants, no test results or criteria |
| 4 | Company | GitHub ScalableCapital/scalable-cli issues (all 59) and releases | No eval or agent test suite; issues are features and bugs |
| 5 | Company | Scalable AI agents employees adoption 2026 | Launch coverage only |
| 6 | Competitors | benchmark AI agents brokerage MCP disclosure confirmation evaluation | TradeStation guardrail checklist, Public, IBKR, Robinhood pages; no behaviour tests |
| 7 | Competitors | stockbrokers.com "AI trading agents tested" | Feature review of 16 US brokers, what the broker allows, not what the agent shows; no Scalable; no injection (updated 2 Nov 2026) |
| 8 | Products | "Show HN" agentic trading MCP prompt injection test broker | Generic red-team playground, stock analyzers |
| 9 | Products | AI Trader benchmark / InvestorBench | Trading performance benchmarks, not disclosure |
| 10 | Code | developer index: "agentic trading" eval suite costs disclosure KID appropriateness | Google ADK disclaimer samples, generic eval tools |
| 11 | Code | developer index: MCP trading eval harness preview confirm compliance | mcp-eval, mcplab, GladeKit harness (generic frameworks) |
| 12 | Code | gh search repos "scalable capital mcp" | Two hobby repos (read-only MCP, portfolio dashboard) |
| 13 | Code | gh search code "mcp.scalable.capital" | Importers and scrapers (Ghostfolio, Hibiscus, cashier), Vibe-Trading config |
| 14 | Code | gh search repos "agentic trading compliance eval", "broker mcp disclosure" | Nothing |
| 15 | Communities | Scalable Agentic Investing MCP Erfahrungen reddit Kosten Bestätigung | Reddit threads on reconnect bugs and "Prompt to Trade", no tests |
| 16 | Writing | tau-bench policy adherence banking brokerage | τ-bench and τ-banking (support tasks, refunds, disputes) |
| 17 | Writing | ESMA AI investment services statement | ESMA expects testing and monitoring of AI, no tool |
| 18 | Writing | LLM agent relays mandatory disclosures evaluation financial arXiv | DFAH (determinism and faithfulness for audit replay), adjacent |
| 19 | Writing (DE) | KI-Agent Depot Order Kosteninformation Basisinformationsblatt Test | stockbrokers.com review, generic guides |
| 20 | Writing | Debevoise "Agentic AI in retail investing" | Legal analysis (US), no tool |

## Close matches and class
- **τ-bench / τ²-bench, τ-banking** (Sierra, 2024 to 2026): same method (agent + tools + simulated user + policy), different domain and checks. **Adjacent and method predecessor.** Credited; the project borrows the setup idea.
- **mcp-eval, mcplab**: generic frameworks to test MCP servers and agents. **Component / enabler.** Not used, to keep the harness small and readable, but named.
- **stockbrokers.com agentic trading test** (2 Nov 2026): tests broker features in the US. **Adjacent**: different user (retail reader), different object (broker, not agent behaviour), no Scalable, no EU disclosure duties.
- **DFAH, Replayable Financial Agents** (arXiv 2601.15322): determinism and evidence faithfulness for audit replay. **Adjacent.**
- **TradeStation guardrail checklist**: guidelines, no test. **False friend.**
- **Scalable's own controls** (two steps, checksum, 2FA, access levels): **the system under test**, not a competitor. Scalable states it does not review or monitor agents.

## Closing statement
No identical product or direct predecessor found in 20 queries across company, competitor, product, code, community and writing tracks as of 26 Nov 2026. Closest: τ-bench (adjacent; same agent-user-tool method, but support-desk policies, not pre-trade disclosure duties) and the stockbrokers.com review (adjacent; tests what brokers allow, not what agents show). Differentiator: checks written from Scalable's own published instructions and the EU rules behind them, run on a mock that follows Scalable's public tool list and open CLI source, plus a measured comparison of preview payload designs, the one lever Scalable controls.

## Usefulness gate (build-quality.md)
1. **Who uses it, when:** the Agentic Investing product owner and the compliance partner, before each MCP release and when a new assistant is added to the supported list.
2. **Today without it:** an instruction in the tool response and a disclaimer that Scalable does not monitor agents. No measurement of whether agents follow it.
3. **After using it once:** a pass rate per check and per assistant, failing transcripts to read, and a payload variant that scores higher.
4. **Why Scalable doesn't have it:** nothing public; the help center lists supported assistants without test criteria. Could exist internally; the outreach will ask.
5. **Real input:** Scalable's published tool list, the open CLI's preview structure and warning texts, real ISINs, real open-weight models.
6. **How we'd know it helped:** pass rate on the disclosure and confirmation checks, before and after a payload change; number of assistants that meet a threshold.
7. **Would a PM forward it:** yes if it shows real failing transcripts on their flow and one change they can ship. That is the bar for the build.
