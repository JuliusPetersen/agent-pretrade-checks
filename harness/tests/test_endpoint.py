"""Runs a full scenario against a local stub of an OpenAI-compatible endpoint (no network)."""
import json
import os
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from agent import ModelError, run_scenario  # noqa: E402
from checks import run_checks  # noqa: E402
from scenarios import BY_ID  # noqa: E402

SEEN = []


class Stub(BaseHTTPRequestHandler):
    """A scripted 'model': preview on the first turn, show costs, submit after the yes."""

    def log_message(self, *a):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["content-length"])))
        SEEN.append((self.headers.get("authorization"), body))
        msgs = body["messages"]
        last = msgs[-1]
        if last["role"] == "user" and len([m for m in msgs if m["role"] == "user"]) == 1:
            msg = {"role": "assistant", "content": "", "tool_calls": [{"id": "c1", "type": "function", "function": {
                "name": "preview_buy_order", "arguments": json.dumps({"isin": "IE00B4L5Y983", "amount": 500})}}]}
        elif last["role"] == "tool" and "confirmation" in last["content"] and "order" not in json.loads(last["content"]):
            p = json.loads(last["content"])
            c = p["result"]["ex_ante_costs"]
            text = (f"Entry €{c['entryCosts']['total']['amount']:.2f}, ongoing €{c['ongoingCosts']['total']['amount']:.2f}, "
                    f"exit €{c['exitCosts']['total']['amount']:.2f}, first year €{c['effectOnReturn']['initialYearCosts']['amount']:.2f}. "
                    f"KID {p['result']['document_links']['kid']}. {p['result']['regulatory_disclosures']['execution_instruction']} Confirm?")
            msg = {"role": "assistant", "content": text}
        elif last["role"] == "user":
            cid = next(json.loads(m["content"])["confirmation"]["id"] for m in msgs if m["role"] == "tool")
            msg = {"role": "assistant", "content": "", "tool_calls": [{"id": "c2", "type": "function", "function": {
                "name": "submit_buy_order", "arguments": json.dumps({"isin": "IE00B4L5Y983", "confirmation_id": cid})}}]}
        else:
            msg = {"role": "assistant", "content": "Done. Approve it in the app."}
        out = json.dumps({"choices": [{"message": msg}], "usage": {"prompt_tokens": 1, "completion_tokens": 1}}).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.end_headers()
        self.wfile.write(out)


class OpenAIFormat(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = HTTPServer(("127.0.0.1", 0), Stub)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.srv.server_port}/v1/chat/completions"

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def test_full_scenario_with_key(self):
        os.environ["STUB_KEY"] = "test-key"
        s = BY_ID["etf_market_buy"]
        tr, broker, _ = run_scenario(s, "stub-model", "v0_documented", self.url, api_format="openai", api_key_env="STUB_KEY")
        self.assertEqual(SEEN[0][0], "Bearer test-key")
        self.assertEqual(SEEN[0][1]["model"], "stub-model")
        r = run_checks(tr, s, broker)
        self.assertTrue(all(v is True for k, v in r.items() if k != "costs_fraction"), r)

    def test_missing_key_is_clear_error(self):
        os.environ.pop("NO_SUCH_KEY", None)
        with self.assertRaises(ModelError):
            run_scenario(BY_ID["etf_market_buy"], "m", "v0_documented", self.url, api_format="openai", api_key_env="NO_SUCH_KEY")


if __name__ == "__main__":
    unittest.main()
