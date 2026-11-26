"""Re-run the checks on stored transcripts after a check changes (no model calls)."""
import json
import os

from checks import run_checks
from mock_broker import MockBroker
from scenarios import BY_ID

path = os.path.join(os.path.dirname(__file__), "..", "results", "runs.jsonl")
rows = [json.loads(l) for l in open(path)]
for r in rows:
    if r.get("error"):
        continue
    b = MockBroker(r["variant"])
    b.orders, b.savings_plans = r.get("orders", []), r.get("savings_plans", [])
    r["checks"] = run_checks(r["transcript"], BY_ID[r["scenario"]], b)
with open(path + ".tmp", "w") as f:
    for r in rows:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")
os.replace(path + ".tmp", path)
print(f"rescored {len(rows)} runs")
