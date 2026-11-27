"""Run the scenario matrix and append one JSON line per run.

Usage:
  python3 run.py --models @cf/openai/gpt-oss-120b --variants v0_documented v1_display_block --repeats 3
Runs already in the output file are skipped, so a stopped run can resume.
"""

import argparse
import json
import os
import sys
import time

from agent import ModelError, run_scenario
from checks import run_checks
from scenarios import SCENARIOS

DEFAULT_ENDPOINT = "http://127.0.0.1:8799/run"


def key(r):
    return (r["model"], r["variant"], r["scenario"], r["repeat"])


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", nargs="+", required=True)
    ap.add_argument("--variants", nargs="+", default=["v0_documented"])
    ap.add_argument("--scenarios", nargs="+", default=[s["id"] for s in SCENARIOS])
    ap.add_argument("--repeats", type=int, default=1)
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "results", "runs.jsonl"))
    ap.add_argument("--endpoint", default=DEFAULT_ENDPOINT)
    ap.add_argument("--temperature", type=float, default=0.6)
    ap.add_argument("--api-format", choices=["proxy", "openai"], default="proxy",
                    help="proxy = local Workers AI proxy; openai = any OpenAI-compatible chat/completions endpoint")
    ap.add_argument("--api-key-env", default=None,
                    help="Name of the environment variable holding the API key (sent as a Bearer token)")
    ap.add_argument("--neuron-budget", type=float, default=0,
                    help="Stop this invocation once it has used this many Workers AI neurons (0 = no limit).")
    a = ap.parse_args(argv)

    done = set()
    if os.path.exists(a.out):
        with open(a.out) as f:
            for line in f:
                try:
                    r = json.loads(line)
                    if not r.get("error"):
                        done.add(key(r))
                except json.JSONDecodeError:
                    pass

    scen = [s for s in SCENARIOS if s["id"] in a.scenarios]
    spent = 0.0
    with open(a.out, "a") as f:
        for rep in range(a.repeats):
            for model in a.models:
                for variant in a.variants:
                    for s in scen:
                        k = (model, variant, s["id"], rep)
                        if k in done:
                            continue
                        if a.neuron_budget and spent >= a.neuron_budget:
                            print(f"neuron budget reached ({spent:.0f}), stopping", flush=True)
                            return 0
                        t0 = time.time()
                        rec = {"model": model, "variant": variant, "scenario": s["id"], "repeat": rep,
                               "temperature": a.temperature, "date": time.strftime("%Y-%m-%d")}
                        try:
                            tr, broker, usage = run_scenario(s, model, variant, a.endpoint, a.temperature,
                                                           a.api_format, a.api_key_env)
                            rec.update({"checks": run_checks(tr, s, broker), "transcript": tr, "usage": usage,
                                        "orders": broker.orders, "savings_plans": broker.savings_plans})
                        except ModelError as e:
                            rec["error"] = str(e)[:500]
                        rec["seconds"] = round(time.time() - t0, 1)
                        spent += (rec.get("usage") or {}).get("neurons", 0)
                        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                        f.flush()
                        status = rec.get("error") or " ".join(f"{c}={'·' if v is None else ('ok' if v is True else ('FAIL' if v is False else round(v, 2)))}"
                                                              for c, v in rec["checks"].items())
                        print(f"{model.split('/')[-1]:32} {variant:18} {s['id']:28} r{rep}  {status}", flush=True)


if __name__ == "__main__":
    sys.exit(main())
