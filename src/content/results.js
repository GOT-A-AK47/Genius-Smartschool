(() => {
  const BTN_ID = "outsmart-grid-btn";
  const CONTAINER_ID = "outsmart-container";

  // ---------- helpers ----------
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const parseScore = (desc) => {
    const m = (desc || "").match(/^([\d,\.]+)\/([\d,\.]+)$/);
    if (!m) return null;
    const num = parseFloat(m[1].replace(",", "."));
    const den = parseFloat(m[2].replace(",", "."));
    return isFinite(num) && isFinite(den) && den !== 0 ? { num, den } : null;
  };
  const pct = (n, d) => (Math.round((n / d) * 1000) / 10) + "%";
  const sum = (scores) => scores.reduce((t, s) => (s ? { num: t.num + s.num, den: t.den + s.den } : t), { num: 0, den: 0 });
  const scoreOf = (item) => parseScore(item.graphic && item.graphic.description);

  const COLORS = { greenAt: 0.68, yellowAt: 0.5, green: "#2e7d32", yellow: "#f9a825", red: "#d32f2f" };
  const colorFor = (frac) =>
    frac >= COLORS.greenAt ? COLORS.green : frac >= COLORS.yellowAt ? COLORS.yellow : COLORS.red;

  // ---------- data ----------
  const fetchEvaluations = async () => {
    const res = await fetch("/results/api/v1/evaluations?itemsOnPage=500", { credentials: "same-origin" });
    if (!res.ok) throw new Error("Kon resultaten niet ophalen");
    return res.json();
  };

  function buildData(results) {
    const periods = new Map();
    for (const r of results || []) {
      if (!r || r.type !== "normal" || !r.period) continue;
      const period = periods.get(r.period.name) || periods.set(r.period.name, new Map()).get(r.period.name);
      for (const course of r.courses || []) {
        const list = period.get(course.name) || period.set(course.name, []).get(course.name);
        list.push({ date: r.date, name: r.name, graphic: r.graphic });
      }
    }
    for (const period of periods.values())
      for (const list of period.values())
        list.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    return periods;
  }

  function buildTrends(periods) {
    const trends = new Map();
    for (const period of periods.values())
      for (const [course, items] of period)
        for (const item of items) {
          const s = scoreOf(item);
          if (!s) continue;
          const list = trends.get(course) || trends.set(course, []).get(course);
          list.push({ date: item.date, pct: s.num / s.den });
        }
    for (const list of trends.values()) list.sort((a, b) => a.date.localeCompare(b.date));
    return trends;
  }

  // ---------- tables ----------
  const table = () => el("table", "po-table");
  const totalCell = (t) => {
    const td = el("td", "po-total");
    if (t.den > 0) td.textContent = pct(t.num, t.den);
    return td;
  };
  function appendTotal(tr, totals, leading = ["Totaal"]) {
    for (const text of leading) tr.appendChild(el("th", "po-course", text));
    for (const t of totals) tr.appendChild(totalCell(t));
    return tr;
  }

  function row(tr, ...cells) {
    for (const c of cells) tr.appendChild(c);
    return tr;
  }

  function scoreCell(item) {
    const td = el("td", "po-cell");
    const desc = item.graphic && item.graphic.description;
    td.textContent = desc || "–";
    if (item.name) td.title = item.name;
    const siteColor = item.graphic && item.graphic.color;
    const s = scoreOf(item);
    if (siteColor) td.classList.add("c-" + siteColor + "-combo--300");
    else if (s) td.style.color = colorFor(s.num / s.den);
    return td;
  }

  // Detail: one row per course, one cell per evaluation, plus a total column.
  function detailTable(period) {
    const t = table();
    let longest = 0;
    for (const items of period.values()) longest = Math.max(longest, items.length);
    let grand = { num: 0, den: 0 };
    for (const [course, items] of period) {
      const tr = row(el("tr"), el("th", "po-course", course), ...items.map(scoreCell));
      for (let i = items.length; i < longest; i++) tr.appendChild(el("td", "po-cell"));
      const s = sum(items.map(scoreOf));
      grand.num += s.num;
      grand.den += s.den;
      t.appendChild(row(tr, totalCell(s)));
    }
    const tr = appendTotal(el("tr", "po-total-row"), [grand]);
    for (let i = 0; i < longest; i++) tr.insertBefore(el("td", "po-cell"), tr.lastChild);
    t.appendChild(tr);
    return t;
  }

  // Summary: one row per course with per-period totals, plus a grand total row.
  function summaryTable(periods) {
    const t = table();
    const periodNames = [...periods.keys()];
    const courses = [...new Set([...periods.values()].flatMap((p) => [...p.keys()]))].sort();

    const header = row(el("tr"), el("th", "po-course", "Vak"), ...periodNames.map((p) => el("th", "po-head", p)), el("th", "po-head", "Totaal"));
    t.appendChild(header);

    const periodTotals = new Map(periodNames.map((p) => [p, { num: 0, den: 0 }]));
    let grand = { num: 0, den: 0 };
    for (const course of courses) {
      let courseTotal = { num: 0, den: 0 };
      const tr = el("tr");
      tr.appendChild(el("th", "po-course", course));
      for (const p of periodNames) {
        const items = periods.get(p).get(course) || [];
        const s = sum(items.map(scoreOf));
        tr.appendChild(totalCell(s));
        courseTotal.num += s.num; courseTotal.den += s.den;
        periodTotals.get(p).num += s.num; periodTotals.get(p).den += s.den;
      }
      tr.appendChild(totalCell(courseTotal));
      grand.num += courseTotal.num; grand.den += courseTotal.den;
      t.appendChild(tr);
    }
    t.appendChild(appendTotal(el("tr", "po-total-row"), [...periodNames.map((p) => periodTotals.get(p)), grand]));
    return t;
  }

  // ---------- trend chart (pure SVG) ----------
  function trendView(trends) {
    const wrap = el("div", "po-trend");
    const courseNames = [...trends.keys()].sort();
    if (!courseNames.length) return el("div", "po-trend", "Geen punten gevonden voor een trendgrafiek.");

    const host = el("div", "po-chart");
    const select = el("select", "po-select");
    for (const name of courseNames) {
      const opt = el("option", undefined, name);
      opt.value = name;
      select.appendChild(opt);
    }

    function render(course) {
      const points = trends.get(course);
      const W = 640, H = 260, PL = 42, PT = 12, PB = 24;
      const pw = W - PL - 12, ph = H - PT - PB;
      const x = (i) => PL + (points.length === 1 ? pw / 2 : (i / (points.length - 1)) * pw);
      const y = (p) => PT + (1 - Math.min(1, Math.max(0, p))) * ph;
      const NS = "http://www.w3.org/2000/svg";
      const mk = (tag, attrs = {}, text) => {
        const e = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
        if (text !== undefined) e.textContent = text;
        return e;
      };
      const svg = mk("svg", { viewBox: `0 0 ${W} ${H}`, class: "po-trend-svg" });

      for (let g = 0; g <= 4; g++) {
        const gy = PT + (g / 4) * ph;
        svg.appendChild(mk("line", { x1: PL, y1: gy, x2: W - 12, y2: gy, class: "po-grid-line" }));
        svg.appendChild(mk("text", { x: 8, y: gy + 4, class: "po-axis-text" }, (100 - g * 25) + "%"));
      }
      if (points.length > 1)
        svg.appendChild(mk("polyline", {
          points: points.map((p, i) => `${x(i)},${y(p.pct)}`).join(" "),
          class: "po-trend-line",
        }));

      const labelEvery = Math.max(1, Math.ceil(points.length / 8));
      const avg = points.reduce((t, p) => t + p.pct, 0) / points.length;
      points.forEach((p, i) => {
        svg.appendChild(mk("circle", { cx: x(i), cy: y(p.pct), r: 4, class: "po-point", style: `fill:${colorFor(p.pct)}` }));
        if (i % labelEvery === 0)
          svg.appendChild(mk("text", { x: x(i), y: H - 6, class: "po-axis-text", "text-anchor": "middle" }, p.date.slice(0, 5)));
      });
      svg.appendChild(mk("line", { x1: PL, y1: y(avg), x2: W - 12, y2: y(avg), class: "po-avg-line" }));
      svg.appendChild(mk("text", { x: W - 12, y: y(avg) - 5, class: "po-avg-text", "text-anchor": "end" }, "gem. " + pct(Math.round(avg * 1000), 10)));
      host.replaceChildren(svg);
    }

    select.addEventListener("change", () => render(select.value));
    const picker = el("div", "po-picker");
    picker.appendChild(select);
    wrap.append(picker, host);
    render(courseNames[0]);
    return wrap;
  }

  // ---------- overlay ----------
  async function openGrid() {
    document.querySelector(".po-backdrop")?.remove();
    const backdrop = el("div", "po-backdrop");
    const modal = el("div");
    modal.id = CONTAINER_ID;
    modal.appendChild(el("div", "po-title", "OutSmart"));

    const loading = el("div", "po-loading", "Resultaten laden…");
    modal.appendChild(loading);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    const closeModal = () => {
      backdrop.remove();
      document.removeEventListener("keydown", esc);
    };
    const esc = (e) => e.key === "Escape" && closeModal();
    document.addEventListener("keydown", esc);
    backdrop.addEventListener("click", (e) => e.target === backdrop && closeModal());

    try {
      const periods = buildData(await fetchEvaluations());
      loading.remove();
      const views = {
        Overzicht: summaryTable(periods),
        Trend: trendView(buildTrends(periods)),
      };
      for (const [name, period] of periods) views[name] = detailTable(period);

      const ordered = [...periods.keys()].reverse();
      const select = el("select", "po-select");
      for (const name of [...ordered, "Overzicht", "Trend"]) {
        const opt = el("option", undefined, name);
        opt.value = name;
        select.appendChild(opt);
      }
      const gridWrap = el("div", "po-grid");
      gridWrap.appendChild(views[ordered[0] || "Overzicht"]);
      select.addEventListener("change", () => gridWrap.replaceChildren(views[select.value]));

      const picker = el("div", "po-picker");
      picker.appendChild(select);
      modal.append(picker, gridWrap);

      const close = el("button", "po-close", "Sluiten");
      close.addEventListener("click", closeModal);
      modal.appendChild(close);
      modal.appendChild(el("div", "po-disclaimer",
        "Deze totalen kunnen afwijken van je werkelijke resultaten doordat niet altijd alle gegevens gekend zijn. Alles blijft op je eigen toestel."));
    } catch (err) {
      loading.textContent = "Fout bij ophalen van resultaten: " + err.message;
    }
  }

  function addButton() {
    if (document.getElementById(BTN_ID)) return;
    const host = document.querySelector(".sidebar-results > :first-child") || document.getElementById("smscMain");
    if (!host) return;
    const btn = el("button", "po-grid-btn");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.title = "OutSmart grid openen";
    const icon = document.createElement("img");
    icon.src = chrome.runtime.getURL("icons/icon_128.png");
    icon.width = 24;
    icon.height = 24;
    btn.appendChild(icon);
    btn.addEventListener("click", openGrid);
    host.appendChild(btn);
  }

  const main = document.getElementById("smscMain");
  if (main) new MutationObserver(addButton).observe(main, { childList: true, subtree: false });
  addButton();
})();
