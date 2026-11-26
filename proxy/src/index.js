// Thin local proxy: POST /run {model, input} -> env.AI.run(model, input).
// Only listens on localhost through `wrangler dev`. No secrets, no storage.
export default {
  async fetch(request, env) {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/run") {
      return new Response("POST /run only", { status: 404 });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "invalid JSON" }, { status: 400 });
    }
    if (typeof body.model !== "string" || typeof body.input !== "object") {
      return Response.json({ error: "need model and input" }, { status: 400 });
    }
    try {
      const out = await env.AI.run(body.model, body.input);
      return Response.json({ ok: true, out });
    } catch (err) {
      return Response.json({ ok: false, error: String(err && err.message || err) }, { status: 502 });
    }
  },
};
