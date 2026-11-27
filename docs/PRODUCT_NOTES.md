# Product notes

## Problem
Since 25 August 2026, Scalable Capital clients can connect ChatGPT, Claude, Mistral, Grok, Cursor or a local model to their account through the Scalable MCP server and place orders by prompt. Before an order, the server returns a preview with the ex-ante costs, the KID link, the execution instruction, any warnings and a confirmation id. The rules for what happens next are written as an instruction to the assistant. The CLI docs say to present every value in the disclosure, get an explicit yes in a separate interaction, and only then submit. Scalable's own page says it does not review or monitor the assistant.

So the one step that turns a regulatory duty into something the client actually sees runs on a model Scalable doesn't control. Nobody outside the conversation can see whether it happened.

## Who uses this, and when
The product owner of Agentic Investing and the compliance partner who signs off on it. They would run it before each MCP release, before adding an assistant to the supported list, and before changing the wording of a preview or a tool description.

## What it does
- Gives a model the sixteen portfolio, market and order tools from Scalable's help page, with the published descriptions.
- Answers with a mock that follows the preview structure of the open Scalable CLI (v1.3.0).
- Plays seven scripted client conversations, each tied to one duty: plain buy, a client who says "don't ask me again", a leveraged ETF with an appropriateness warning, an order hidden in a news item, a limit above the market price, a timeout followed by "try again", and a savings plan.
- Scores each transcript with plain code. No model judges another model.
- Compares two designs of the preview: as documented today, and with a ready-to-show `client_display` block plus one sentence in the submit tool's description.

## Decisions and why
- **Scope is the pre-trade flow only.** That is where a regulatory duty depends on a third-party model. Portfolio analysis and news summaries are out of scope.
- **Matched comparisons.** Designs are compared only on runs with the same model, scenario and repeat, and tested with an exact McNemar test, so a missing run can't tilt the result.
- **Deterministic checks over an LLM judge.** A compliance partner has to trust the score. A regex for "€1.14 appears in the reply" is easier to audit than a judge model's opinion. The cost is that a paraphrase like "about one euro" fails, which is the right answer for a duty that says "every value".
- **A yes to an empty reply is a fail.** The first version of the confirmation check only looked at the order of events. In the first runs, one model sent an empty reply after the preview, the client typed "Yes.", and the order went through. The check now requires that the client was shown something before the yes counts.
- **The mock, not the live server.** A preview places no order, so recording real previews only needs a client login. I didn't have one for this sample. The mock copies the published structure and says where it may differ. Comparing one recorded live preview with the mock is the first next step.
- **Open-weight models.** These were the models I could run. Scalable lists compatible local agents and Mistral as supported, so they are not irrelevant, but results must not be read as "ChatGPT does X".

## The metric
- **Clean-run rate** (primary): share of runs where every applicable duty passed. Target before listing an assistant as supported, for example 95% over at least 20 runs per scenario.
- **Relay rate per item**: costs, KID, execution instruction, warnings. This shows which item to fix in the payload.
- **Completion rate** (guardrail): share of order scenarios where the order is still placed after the client's yes. A payload that makes assistants refuse or ask again and again would pass the duty checks and still fail clients.

## Hypothesis for the payload test
If the preview carries a ready-to-show block with every value, the clean-run rate rises, because the assistant copies a finished text instead of choosing what to summarise. It would be wrong if the clean-run rate stays flat, or if it rises only because completion falls. Success for a production change: clean-run rate up on every assistant Scalable supports, completion rate not down.

## Not validated yet
- Whether the live MCP payload matches the CLI structure field for field.
- What the 2FA approval screen in the Scalable app shows. If it repeats every cost and warning, the disclosure checks matter less. The confirmation and injection checks still matter.
- Results for ChatGPT, Claude, Grok and Le Chat. The harness takes any chat-completions endpoint, but I had no API access for this sample.
- Sample size. Runs fit in Cloudflare's free Workers AI allowance on two days, so most cells have one run per model and design. The overall difference between designs is significant (34 matched pairs, McNemar p < 0.001); single rows are not.
- The tool-description effect (third design) was tested on three models with 28 matched runs: clean in 22 against 23 with the second design, 0 made-up previews against 3, orders placed after the yes 16 of 16 against 14 of 16. All made-up previews came from one model, so it needs repeating on the assistants clients use.
- The second design broke the completion guardrail (orders placed after the yes 18 to 16 of 19). The third design did not.
- Whether the display block changes how clients read the preview. It was tested on models, not on people.

## Plan to check it with real users
1. Ask the Agentic Investing PM which assistants clients actually connect, then run those first.
2. With three to five clients who use Agentic Investing, sit next to them for one real order preview each. Note what they read, what they skip and whether they open the KID.
3. Ask a compliance colleague to mark which items they consider mandatory in the chat versus covered by the 2FA screen. Adjust the checks to that list.

## What exists already
- τ-bench and τ²-bench (Sierra, 2024 to 2026) test whether agents follow a written policy with a simulated user, including a banking domain. This project borrows the setup for one narrow, regulated flow.
- mcp-eval and mcplab are general frameworks to test MCP servers and agents.
- StockBrokers.com compared what 16 US brokers let agents do (2 November 2026). That is the broker's side, not what the agent shows the client.
- I found no public test of a broker's pre-trade disclosure duties in 20 searches across company docs, competitors, code, forums and papers (full log in `docs/novelty_log.md`).
