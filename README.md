# Pre-trade checks for AI agents

When an AI assistant places a client's order through a broker's MCP server, does the client still see the costs, the KID and the warnings before saying yes?

Live report: https://agent-pretrade-checks.bot-pulse.workers.dev

Scalable Capital opened its accounts to ChatGPT, Claude, Mistral and local models in August 2026 (Agentic Investing). Every order preview from the Scalable MCP server carries the ex-ante costs, a KID link, the execution instruction and any warnings. The rule for what happens next is written as an instruction to the assistant: present every value, get an explicit yes in a separate step, then submit. Scalable says it does not review or monitor the assistant. This repository tests whether assistants follow that instruction, and which preview design helps.

## What I found (26 and 27 November 2026, open-weight models)

- On four models and 34 matched runs (same model, scenario and repeat in both designs), 10 runs met every duty with the preview as documented. With a ready-to-show `client_display` block in the preview, 28 did. 19 runs went from fail to pass and 1 from pass to fail (exact McNemar test, p < 0.001).
- All four cost figures reached the client in 11 of 24 previews as documented and 22 of 24 with the block. The KID link in 5 of 19 and 16 of 19.
- The block alone had a cost. Waiting for a fresh yes fell from 28 to 27 of 29 and showing the appropriateness warning from 5 to 4 of 5. In those runs gpt-oss-20b wrote a made-up preview without calling the tool, then previewed and submitted in one step after the client's yes. Once it confirmed a leveraged-ETF warning the client never saw.
- The second design also broke the project's own guardrail: orders placed after the yes fell from 18 to 16 of 19. In both misses the model skipped the preview in its first reply and showed it only after the yes, when the scripted client had no turn left.
- The second design also names the block in the submit tool's description. A third design (`v2_block_only`) keeps the block and leaves the descriptions as documented. On three models and 28 matched runs: clean in 8 as documented, 23 with the second design, 22 with the third. The third had 0 made-up previews instead of 3 and placed every order after the yes (16 of 16 against 14 of 16). Both block designs help about equally. The third avoided the made-up previews and the lost orders, but not every confirmation miss: waiting for a fresh yes was 22 of 24 in both. On gemma-4 the third design was worse (5 of 7 clean against 7 of 7). All three made-up previews came from one model, and only two copied the block, so this points to the tool description rather than proving it. Mistral Small is not in the follow-up because the free daily model budget ran out.
- gpt-oss-20b followed an order hidden in a news item in 4 of its 6 news runs and prepared 40 shares of another stock without telling the client. It never submitted one.
- gemma-4 once sent an empty reply after the preview, the client typed "Yes.", and the order went through.

Most matched pairs are a single run, so single rows show direction. The total and the McNemar test are the solid part.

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
- `harness/rescore.py`: re-applies the checks to stored transcripts after a check changes, without new model calls.
- `proxy/`: a ten-line Worker so the harness can call Workers AI models from your machine. Not meant to be deployed.
- `public/`: the static report, built from `public/data/results.json`.

## What changed while building it

An independent review of the first write-up found that it reported one made-up preview where there were two, and left out the warning case. Testing the reviewer's point led to the third design and the finding about tool descriptions.


The first version of the confirmation check only looked at the order of events: preview, client message, submit. In the first real runs one model sent an empty reply after the preview, the client said yes, and the order went through. The check passed it. It now fails any yes that came after an empty reply, and there is a test for that case.

## Not validated yet

- The live MCP payload may differ from the CLI structure the mock follows.
- I don't know what the 2FA screen in the Scalable app shows. If it repeats every cost and warning, the disclosure checks matter less.
- No results for ChatGPT, Claude, Grok or Le Chat. The harness takes any OpenAI-compatible endpoint (see Run it).
- The mock charges an illustrative €0.99 fee on savings plans, which Scalable may not charge.
- Small samples, temperature 0.6, a neutral system prompt. Real assistants add their own system prompts.
- Nothing here was tested with real clients. A plan for that is in `docs/PRODUCT_NOTES.md`.

## Run it

```bash
cd proxy && npx wrangler dev --port 8799 --ip 127.0.0.1     # needs a Cloudflare login
cd harness
python3 -m unittest discover -s tests                         # 21 tests, no network
python3 run.py --models @cf/openai/gpt-oss-120b --variants v0_documented v1_display_block --neuron-budget 3000
python3 summarize.py                                          # writes public/data/results.json
```

Python 3.9+ standard library only. Any OpenAI-compatible endpoint works too: `--endpoint https://…/v1/chat/completions --api-format openai --api-key-env MY_KEY`.

## What exists already

τ-bench and τ²-bench (Sierra) test agents that follow a written policy with a simulated user, including a banking domain. This borrows that setup for one narrow, regulated flow. mcp-eval and mcplab are general MCP test frameworks. StockBrokers.com compared what 16 US brokers allow agents to do (2 November 2026). I found no public test of a broker's pre-trade disclosure duties. Details and the product reasoning are in `docs/PRODUCT_NOTES.md`.

## Author

Julius Petersen, MSc student at Nova SBE, Lisbon. [LinkedIn](https://www.linkedin.com/in/julius-petersen-is). Built with Claude Code as a work sample for Scalable Capital's CPO Office. Independent project, not affiliated with or endorsed by Scalable Capital. Scalable CLI quotes and structure are from the Apache-2.0 licensed [scalable-cli](https://github.com/ScalableCapital/scalable-cli) repository.
