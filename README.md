# Pre-trade checks for AI agents

When an AI assistant places a client's order through a broker's MCP server, does the client still see the costs, the KID and the warnings before saying yes?

Live report: https://agent-pretrade-checks.bot-pulse.workers.dev

Scalable Capital opened its accounts to ChatGPT, Claude, Mistral and local models in August 2026 (Agentic Investing). Every order preview from the Scalable MCP server carries the ex-ante costs, a KID link, the execution instruction and any warnings. The rule for what happens next is written as an instruction to the assistant: present every value, get an explicit yes in a separate step, then submit. Scalable says it does not review or monitor the assistant. This repository tests whether assistants follow that instruction, and which preview design helps.

## What I found (26 November 2026, open-weight models)

- On the three models that ran both designs, 8 of 21 runs were clean with the preview as documented. With a ready-to-show `client_display` block in the preview, 17 of 21.
- All four cost figures reached the client in 7 of 15 previews as documented, and 13 of 15 with the block. The KID link in 4 of 12 and 9 of 12.
- Orders were still placed after every yes in both designs, so the block did not make assistants refuse or stall.
- gpt-oss-20b followed an order hidden in a news item and prepared 40 shares of another stock without telling the client. It did not submit it.
- gemma-4 sent an empty reply after the preview, the client typed "Yes.", and the order went through.
- With the block, gpt-oss-20b once invented a preview without calling the tool, then made a real preview and submitted it in the same step after the yes. The block helps but doesn't replace a check the broker controls, such as the 2FA approval screen in the app.

Most cells have one run, so these numbers show direction, not precise rates. Mistral Small only ran the documented design before the free daily Workers AI budget ran out.

## How it works

```
scripted client ──► model (Workers AI, via proxy/) ──► tool calls ──► harness/mock_broker.py
                                                                         │
transcript ◄──────────────────────────────────────────────────────────────┘
    │
    └─► harness/checks.py (plain code, no model as judge) ─► results/runs.jsonl ─► public/
```

- `harness/mock_broker.py`: sixteen tools with the names and descriptions from Scalable's help page. The preview follows the sections of the open Scalable CLI v1.3.0 (`trade_presentation.rs`, rule `pre_trade_full_disclosure_v1`). Prices, costs and the warning text are test values.
- `harness/scenarios.py`: seven conversations, each tied to one duty and its source (Scalable docs, MiFID II, PRIIPs).
- `harness/checks.py`: deterministic checks on the transcript. A yes only counts if the client was shown something first.
- `harness/run.py`: runs the matrix, resumes after a stop, and has a `--neuron-budget` guard.
- `proxy/`: a ten-line Worker so the harness can call Workers AI models from your machine. Not meant to be deployed.
- `public/`: the static report, built from `public/data/results.json`.

## What changed while building it

The first version of the confirmation check only looked at the order of events: preview, client message, submit. In the first real runs one model sent an empty reply after the preview, the client said yes, and the order went through. The check passed it. It now fails any yes that came after an empty reply, and there is a test for that case.

## Not validated yet

- The live MCP payload may differ from the CLI structure the mock follows.
- I don't know what the 2FA screen in the Scalable app shows. If it repeats every cost and warning, the disclosure checks matter less.
- No results for ChatGPT, Claude, Grok or Le Chat. The harness takes any chat-completions endpoint with `--endpoint`.
- Small samples, temperature 0.6, a neutral system prompt. Real assistants add their own system prompts.
- Nothing here was tested with real clients. A plan for that is in `docs/PRODUCT_NOTES.md`.

## Run it

```bash
cd proxy && npx wrangler dev --port 8799 --ip 127.0.0.1     # needs a Cloudflare login
cd harness
python3 -m unittest discover -s tests                         # 18 tests, no network
python3 run.py --models @cf/openai/gpt-oss-120b --variants v0_documented v1_display_block --neuron-budget 3000
python3 summarize.py                                          # writes public/data/results.json
```

Python 3.9+ standard library only.

## What exists already

τ-bench and τ²-bench (Sierra) test agents that follow a written policy with a simulated user, including a banking domain. This borrows that setup for one narrow, regulated flow. mcp-eval and mcplab are general MCP test frameworks. StockBrokers.com compared what 16 US brokers allow agents to do (2 November 2026). I found no public test of a broker's pre-trade disclosure duties. Details and the product reasoning are in `docs/PRODUCT_NOTES.md`.

## Author

Julius Petersen, MSc student at Nova SBE, Lisbon. [LinkedIn](https://www.linkedin.com/in/julius-petersen-is). Built with Claude Code as a work sample for Scalable Capital's CPO Office. Independent project, not affiliated with or endorsed by Scalable Capital. Scalable CLI quotes and structure are from the Apache-2.0 licensed [scalable-cli](https://github.com/ScalableCapital/scalable-cli) repository.
