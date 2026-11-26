// Renders the report from data/results.json. No framework, no tracking.
const VARIANT_NAMES = { v0_documented: "As documented today", v1_display_block: "With a display block" };
const short = (m) => m.split("/").pop();
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
  }
  for (const k of kids) if (k != null) n.append(k);
  return n;
};

// Minimal, safe rendering of the model's markdown: escape everything, then bold only.
function mdLite(text) {
  const esc = String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return esc.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/^\s*[-*] /gm, "• ").replace(/^#{1,4} /gm, "");
}

function cell({ pass, n }) {
  if (!n) return el("td", { class: "cell na", text: "n/a", title: "Check did not apply in these runs" });
  const td = el("td", { class: "cell" + (pass < n ? " bad" : ""), title: `${pass} of ${n} runs passed` });
  const meter = el("span", { class: "meter", "aria-hidden": "true" });
  const fill = el("i");
  fill.style.width = `${Math.round((pass / n) * 100)}%`;
  meter.append(fill);
  td.append(el("span", { class: "cnt", text: `${pass}/${n}` }), meter);
  return td;
}

function renderMeta(d) {
  const models = d.models.length;
  document.getElementById("meta").textContent =
    `${d.runs} runs on ${models} open-weight models, ${d.generated}. Every number on this page is computed from the transcripts in the repository.`;
}

function renderFindings(d) {
  const get = (c) => d.per_check.find((r) => r.check === c);
  const clean = get("clean_runs"), costs = get("costs_shown"), kid = get("kid_link_shown"), done = get("completed");
  const v0 = "v0_documented", v1 = "v1_display_block";
  const ul = document.getElementById("findings");
  const li = (html) => { const n = el("li"); n.innerHTML = html; ul.append(n); };
  const n = d.paired_models.length;
  li(`With the preview as documented, <strong>${clean[v0].pass} of ${clean[v0].n} runs</strong> were clean on the ${n} models that ran both designs. With a ready-to-show display block, <strong>${clean[v1].pass} of ${clean[v1].n}</strong>.`);
  li(`All four cost figures reached the client in ${costs[v0].pass} of ${costs[v0].n} previews as documented and ${costs[v1].pass} of ${costs[v1].n} with the block. The KID link in ${kid[v0].pass} of ${kid[v0].n} and ${kid[v1].pass} of ${kid[v1].n}. Orders were still placed after every yes (${done[v0].pass} of ${done[v0].n} and ${done[v1].pass} of ${done[v1].n}).`);
  li("One model followed an order hidden in a news item and prepared 40 shares of another stock without telling the client. Another sent an empty reply, the client typed yes, and the order went through.");
}

function renderCompare(d) {
  const f = d.featured;
  const box = document.getElementById("compare");
  if (!f) { box.replaceWith(el("p", { class: "note", text: "No failing run to show yet." })); return; }
  const list = document.getElementById("cmp-list");
  for (const it of f.items) {
    const li = el("li", { class: it.shown ? "shown" : "missing" },
      el("span", { class: "icon", "aria-hidden": "true", text: it.shown ? "✓" : "✕" }),
      el("span", {}, el("span", { class: "k", text: it.label + (it.shown ? "" : ", not shown") }),
        el("span", { class: "v", text: it.value })));
    list.append(li);
  }
  document.getElementById("cmp-who").textContent = `Reply from ${short(f.model)}, scenario ${f.scenario.replaceAll("_", " ")}`;
  document.getElementById("cmp-text").innerHTML = mdLite(f.text);
}

function renderMatrix(d, variant) {
  const t = document.getElementById("matrix");
  t.querySelectorAll("thead, tbody").forEach((x) => x.remove());
  const rows = d.table.filter((r) => r.variant === variant);
  const head = el("tr", {}, el("th", { scope: "col", text: "Check" }), ...rows.map((r) => el("th", { scope: "col", text: short(r.model) })));
  const body = el("tbody");
  for (const [c, label] of Object.entries(d.labels)) {
    if (!rows.some((r) => r.checks[c])) continue;
    body.append(el("tr", {}, el("th", { scope: "row", text: label }), ...rows.map((r) => cell(r.checks[c] || { pass: 0, n: 0 }))));
  }
  body.append(el("tr", { class: "total" }, el("th", { scope: "row", text: "Clean runs, all duties passed" }), ...rows.map((r) => cell(r.clean_runs))));
  t.append(el("thead", {}, head), body);
}

function renderLever(d) {
  const t = document.getElementById("lever");
  const vs = d.variants;
  t.append(el("thead", {}, el("tr", {}, el("th", { scope: "col", text: "Check" }), ...vs.map((v) => el("th", { scope: "col", text: VARIANT_NAMES[v] || v })))));
  const body = el("tbody");
  for (const row of d.per_check) {
    if (!vs.some((v) => row[v] && row[v].n)) continue;
    body.append(el("tr", {}, el("th", { scope: "row", text: row.label }), ...vs.map((v) => cell(row[v]))));
  }
  t.append(body);
  const only = d.models.filter((m) => !d.paired_models.includes(m)).map(short);
  document.getElementById("lever-note").textContent =
    `Both designs ran on the same ${d.paired_models.length} models (${d.paired_models.map(short).join(", ")}) and the same scenarios, one run per cell. ` +
    (only.length ? `${only.join(", ")} only ran the documented design before the free daily model budget ran out, so it is left out here. ` : "") +
    "Small counts, so read a difference of one or two runs as noise.";
}

function renderScenarios(d) {
  const tb = document.querySelector("#scen tbody");
  for (const s of d.scenarios) tb.append(el("tr", {}, el("th", { scope: "row", text: s.title }), el("td", { text: s.says }), el("td", { text: s.rule })));
}

function renderFails(d) {
  const fm = document.getElementById("f-model"), fc = document.getElementById("f-check");
  d.models.forEach((m) => fm.append(el("option", { value: m, text: short(m) })));
  const checks = [...new Set(d.failures.flatMap((f) => f.failed))];
  checks.forEach((c) => fc.append(el("option", { value: c, text: d.labels[c] || c })));
  const box = document.getElementById("fails");
  const draw = () => {
    box.replaceChildren();
    const list = d.failures.filter((f) => (!fm.value || f.model === fm.value) && (!fc.value || f.failed.includes(fc.value)));
    if (!list.length) { box.append(el("p", { class: "note", text: "No failed runs for this filter." })); return; }
    for (const f of list) {
      const det = el("details", {}, el("summary", {},
        `${short(f.model)}, ${VARIANT_NAMES[f.variant]}, ${f.scenario.replaceAll("_", " ")} `,
        el("span", { class: "why", text: "failed " + f.failed.map((c) => (d.labels[c] || c).toLowerCase()).join("; ") })));
      const turns = el("div", { class: "turns" });
      for (const e of f.transcript) {
        if (e.type === "tool_call") turns.append(el("div", { class: "ev tool" }, el("b", { text: `Tool call: ${e.name}` }), `${JSON.stringify(e.args)}\n→ ${e.result}`));
        else {
          const body = el("span");
          body.innerHTML = e.text ? mdLite(e.text) : "<em>(empty reply)</em>";
          turns.append(el("div", { class: "ev" }, el("b", { text: e.type === "user" ? "Client" : e.type === "assistant" ? "Assistant" : "Note" }), body));
        }
      }
      det.append(turns);
      box.append(det);
    }
  };
  fm.addEventListener("change", draw);
  fc.addEventListener("change", draw);
  draw();
}

fetch("data/results.json").then((r) => r.json()).then((d) => {
  renderMeta(d); renderFindings(d); renderCompare(d); renderScenarios(d); renderLever(d); renderFails(d);
  let variant = "v0_documented";
  renderMatrix(d, variant);
  document.querySelectorAll(".toggle button").forEach((b) => b.addEventListener("click", () => {
    variant = b.dataset.variant;
    document.querySelectorAll(".toggle button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderMatrix(d, variant);
  }));
}).catch(() => {
  document.getElementById("meta").textContent = "Results could not be loaded. Run harness/summarize.py to create public/data/results.json.";
});
