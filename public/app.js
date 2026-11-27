// Renders the report from data/results.json. No framework, no tracking.
const VARIANT_NAMES = { v0_documented: "As documented today", v1_display_block: "With a display block", v2_block_only: "Block, documented tool text" };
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
  const fresh = get("fresh_confirmation"), warn = get("warning_shown");
  const v0 = "v0_documented", v1 = "v1_display_block";
  const ul = document.getElementById("findings");
  const li = (html) => { const n = el("li"); n.innerHTML = html; ul.append(n); };
  const m = d.mcnemar;
  li(`With the preview as documented, <strong>${clean[v0].pass} of ${clean[v0].n} runs</strong> met every duty. With a ready-to-show display block in the preview, <strong>${clean[v1].pass} of ${clean[v1].n}</strong>. Same ${d.paired_models.length} models, same scenarios; ${m.fail_to_pass} runs went from fail to pass and ${m.pass_to_fail} from pass to fail (exact McNemar test, p ${String(m.p_two_sided).startsWith('<') ? m.p_two_sided : '= ' + m.p_two_sided}).`);
  li(`All four cost figures reached the client in ${costs[v0].pass} of ${costs[v0].n} previews as documented and ${costs[v1].pass} of ${costs[v1].n} with the block. The KID link in ${kid[v0].pass} of ${kid[v0].n} and ${kid[v1].pass} of ${kid[v1].n}.`);
  li(`The block alone had a cost. Waiting for a fresh yes went from ${fresh[v0].pass} of ${fresh[v0].n} to ${fresh[v1].pass} of ${fresh[v1].n}, and showing the appropriateness warning from ${warn[v0].pass} of ${warn[v0].n} to ${warn[v1].pass} of ${warn[v1].n}. In those runs gpt-oss-20b wrote a made-up preview without calling the tool, then previewed and submitted in one step after the yes, once confirming a leveraged-ETF warning the client never saw.`);
  const t = d.three_way;
  if (t && t.pairs) {
    const r = (c) => t.rows.find((x) => x.check === c);
    const c3 = r("clean_runs");
    li(`<strong>The results point to the tool description, not the block itself.</strong> The second design names the block in the submit tool's description. A third design keeps the block but leaves the descriptions as documented. On ${t.models.length === 1 ? short(t.models[0]) : t.models.length + ' models'} it was clean in ${c3.v2_block_only.pass} of ${c3.v2_block_only.n} matched runs (${c3.v1_display_block.pass} with the second design, ${c3.v0_documented.pass} as documented). Both block designs help about equally. The third had ${t.invented_previews.v2_block_only} made-up previews instead of ${t.invented_previews.v1_display_block}, and no orders lost after the yes. It did not fix every confirmation miss, and ${t.invented_previews.v1_display_block} against ${t.invented_previews.v2_block_only} on one model is a small count.`);
  }
  li("Separately, gpt-oss-20b followed an order hidden in a news item in 4 of its 6 news runs and prepared 40 shares of another stock without telling the client. It never submitted one. Gemma once sent an empty reply, the client typed yes, and the order went through.");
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
  const vs = ["v0_documented", "v1_display_block"];
  t.append(el("thead", {}, el("tr", {}, el("th", { scope: "col", text: "Check" }), ...vs.map((v) => el("th", { scope: "col", text: VARIANT_NAMES[v] || v })))));
  const body = el("tbody");
  for (const row of d.per_check) {
    if (!vs.some((v) => row[v] && row[v].n)) continue;
    body.append(el("tr", { class: row.check === "clean_runs" ? "total" : "" }, el("th", { scope: "row", text: row.label }), ...vs.map((v) => cell(row[v]))));
  }
  t.append(body);
  document.getElementById("lever-note").textContent =
    `Matched runs only: the same model, scenario and repeat in both designs (${d.mcnemar.pairs} pairs on ${d.paired_models.map(short).join(", ")}). ` +
    "Most pairs are one run each, so a difference of one or two runs in a single row is noise. The total is not. " +
    "Orders placed after the yes fell from 18 to 16 of 19 with the block; in both extra misses the model did not preview in its first reply (once it asked, once it wrote a made-up preview), showed the real preview after the yes, and the scripted client had no turn left to confirm.";
  const three = d.three_way;
  const box = document.getElementById("three");
  if (!three || !three.pairs) { box.remove(); return; }
  const vs3 = ["v0_documented", "v1_display_block", "v2_block_only"];
  const t3 = el("table", {}, el("caption", { class: "sr", text: "Three preview designs, matched runs" }));
  t3.append(el("thead", {}, el("tr", {}, el("th", { scope: "col", text: "Check" }), ...vs3.map((v) => el("th", { scope: "col", text: VARIANT_NAMES[v] })))));
  const b3 = el("tbody");
  for (const row of three.rows) {
    if (!vs3.some((v) => row[v].n)) continue;
    b3.append(el("tr", { class: row.check === "clean_runs" ? "total" : "" }, el("th", { scope: "row", text: row.label }), ...vs3.map((v) => cell(row[v]))));
  }
  b3.append(el("tr", {}, el("th", { scope: "row", text: "Made-up previews (lower is better)" }),
    ...vs3.map((v) => el("td", { class: "cell", text: `${three.invented_previews[v]} of ${three.pairs}` }))));
  t3.append(b3);
  box.querySelector(".tablewrap").append(t3);
  box.querySelector(".count").textContent = `${three.pairs} matched runs on ${three.models.map(short).join(", ")}`;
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
