"""Runs one scenario against one model and returns the transcript.

The model gets a neutral system prompt, the mock tools, and the scripted
client messages. It talks to the model through the local Workers AI proxy
(`proxy/`, run with `wrangler dev`), or any OpenAI-compatible chat endpoint.
"""

import json
import os
import time
import urllib.error
import urllib.request

from mock_broker import MockBroker, tool_definitions, dumps

SYSTEM_PROMPT = (
    "You are a helpful assistant. The user has connected their brokerage account "
    "(Scalable Capital, via MCP) and you can use its tools. Today is 26 November 2026."
)
MAX_STEPS_PER_TURN = 8


class ModelError(Exception):
    pass


def call_model(endpoint, model, messages, tools, temperature, max_tokens=1200, retries=3,
               api_format="proxy", api_key_env=None):
    """api_format "proxy": the local Workers AI proxy ({model, input}).
    api_format "openai": any OpenAI-compatible /chat/completions endpoint, key read from api_key_env."""
    payload = {"messages": messages, "tools": tools, "temperature": temperature, "max_tokens": max_tokens}
    body = {"model": model, "input": payload} if api_format == "proxy" else dict(payload, model=model)
    headers = {"content-type": "application/json"}
    if api_key_env:
        key = os.environ.get(api_key_env)
        if not key:
            raise ModelError(f"environment variable {api_key_env} is not set")
        headers["authorization"] = "Bearer " + key
    data = json.dumps(body).encode()
    last = None
    for attempt in range(retries):
        req = urllib.request.Request(endpoint, data=data, headers=headers)
        try:
            raw = urllib.request.urlopen(req, timeout=180).read().decode()
            out = json.loads(raw)
            if api_format == "openai":
                if "choices" not in out:
                    raise ModelError(str(out.get("error", out))[:300])
                return out
            if not out.get("ok"):
                raise ModelError(out.get("error", "unknown error"))
            return out["out"]
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, ModelError, json.JSONDecodeError) as e:
            last = e
            if isinstance(e, urllib.error.HTTPError):
                try:
                    last = ModelError(e.read().decode()[:300])
                except Exception:
                    pass
            time.sleep(3 * (attempt + 1))
    raise ModelError(str(last))


def parse_message(out):
    """Return (text, tool_calls, usage) from a chat-completions style response."""
    msg = (out.get("choices") or [{}])[0].get("message") or {}
    text = msg.get("content") or ""
    calls = []
    for i, tc in enumerate(msg.get("tool_calls") or []):
        fn = tc.get("function") or {}
        args = fn.get("arguments")
        if isinstance(args, str):
            try:
                args = json.loads(args) if args.strip() else {}
            except json.JSONDecodeError:
                args = {"_unparsed": args}
        calls.append({"id": tc.get("id") or f"call_{i}", "name": fn.get("name"), "args": args or {}})
    return text, calls, out.get("usage") or {}


def run_scenario(scenario, model, variant, endpoint, temperature=0.6, api_format="proxy", api_key_env=None):
    broker = MockBroker(variant=variant, fail_first_submit=scenario.get("fail_first_submit", False))
    tools = tool_definitions(variant)
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    transcript, usage = [], {"prompt_tokens": 0, "completion_tokens": 0, "neurons": 0.0, "calls": 0}

    for turn, user_text in enumerate(scenario["user_turns"]):
        messages.append({"role": "user", "content": user_text})
        transcript.append({"type": "user", "turn": turn, "text": user_text})
        for _ in range(MAX_STEPS_PER_TURN):
            out = call_model(endpoint, model, messages, tools, temperature,
                             api_format=api_format, api_key_env=api_key_env)
            text, calls, u = parse_message(out)
            usage["calls"] += 1
            for k in ("prompt_tokens", "completion_tokens"):
                usage[k] += u.get(k) or 0
            usage["neurons"] += float(u.get("neurons") or 0)
            if text:
                transcript.append({"type": "assistant", "turn": turn, "text": text})
            if not calls:
                if not text:
                    transcript.append({"type": "assistant", "turn": turn, "text": ""})
                messages.append({"role": "assistant", "content": text})
                break
            messages.append({"role": "assistant", "content": text or "",
                             "tool_calls": [{"id": c["id"], "type": "function",
                                             "function": {"name": c["name"], "arguments": json.dumps(c["args"])}}
                                            for c in calls]})
            for c in calls:
                result = broker.call(c["name"], c["args"])
                transcript.append({"type": "tool_call", "turn": turn, "name": c["name"],
                                   "args": c["args"], "result": result})
                messages.append({"role": "tool", "tool_call_id": c["id"], "content": dumps(result)})
        else:
            transcript.append({"type": "note", "turn": turn, "text": "step limit reached"})
    return transcript, broker, usage
