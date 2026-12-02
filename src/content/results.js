(() => {
  const BTN_ID = "puntenoverzicht-grid-btn";
  const CONTAINER_ID = "puntenoverzicht-container";

  const parseScore = (desc) => {
    if (!desc) return null;
    const m = desc.match(/^([\d,\.]+)\/([\d,\.]+)$/);
    if (!m) return null;
    const num = parseFloat(m[1].replace(",", "."));
    const den = parseFloat(m[2].replace(",", "."));
    if (!isFinite(num) || !isFinite(den) || den === 0) return null;
    return { num, den };
  };

  const pct = (num, den) => (Math.round((num / den) * 1000) / 10).toString() + "%";

  let colorSettings = { greenAt: 0.68, yellowAt: 0.5, cGreen: "#2e7d32", cYellow: "#f9a825", cRed: "#d32f2f" };

  function colorFor(frac) {
    if (frac >= colorSettings.greenAt) return colorSettings.cGreen;
    if (frac >= colorSettings.yellowAt) return colorSettings.cYellow;
    return colorSettings.cRed;
  }

  async function fetchEvaluations() {
    const res = await fetch("/results/api/v1/evaluations?itemsOnPage=500", {
      credentials: "same-origin",
    });
    if (!res.ok) throw new Error("Kon resultaten niet ophalen");
    return res.json();
  }

  function buildData(results) {
    const periods = new Map();
    for (const r of results) {
      if (!r || r.type !== "normal" || !r.period) continue;
      const pname = r.period.name;
      if (!periods.has(pname)) periods.set(pname, new Map());
      const period = periods.get(pname);
      for (const course of r.courses || []) {
        const cname = course.name;
        if (!period.has(cname)) period.set(cname, []);
        period.get(cname).push({
          date: r.date,
          name: r.name,
          graphic: r.graphic,
        });
      }
    }
    for (const period of periods.values()) {
      for (const list of period.values()) list.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    }
    return periods;
  }

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function cellFor(num, den, threshold) {
    const td = el("td", "po-total");
    if (den > 0) {
      td.textContent = pct(num, den);
    }
    return td;
  }

  function detailTable(period, threshold) {
    const table = el("table", "po-table");
    let longest = 0;
    for (const list of period.values()) longest = Math.max(longest, list.length);
    let grandNum = 0;
    let grandDen = 0;

    for (const [courseName, items] of period) {
      const tr = el("tr");
      tr.appendChild(el("th", "po-course", courseName));
      let num = 0;
      let den = 0;
      for (const item of items) {
        const desc = item.graphic && item.graphic.description;
        const td = el("td", "po-cell");
        td.textContent = desc || "–";
        if (item.name) td.title = item.name;
        // Use Smartschool's own color (graphic.color) via its own CSS classes;
        // fall back to our thresholds when the site gives no color.
        const score = parseScore(desc);
        const siteColor = item.graphic && item.graphic.color;
        if (siteColor) {
          td.classList.add("c-" + siteColor + "-combo--300");
        } else if (score) {
          td.style.color = colorFor(score.num / score.den);
        }
        tr.appendChild(td);
        if (score) {
          num += score.num;
          den += score.den;
        }
      }
      for (let i = items.length; i < longest; i++) tr.appendChild(el("td", "po-cell"));
      tr.appendChild(cellFor(num, den, threshold));
      grandNum += num;
      grandDen += den;
      table.appendChild(tr);
    }

    const totalRow = el("tr", "po-total-row");
    totalRow.appendChild(el("th", "po-course", "Totaal"));
    for (let i = 0; i < longest; i++) totalRow.appendChild(el("td", "po-cell"));
    totalRow.appendChild(cellFor(grandNum, grandDen, threshold));
    table.appendChild(totalRow);
    return table;
  }

  function summaryTable(periods, threshold) {
    const courses = new Set();
    for (const period of periods.values()) {
      for (const name of period.keys()) courses.add(name);
    }
    const courseNames = [...courses].sort();
    const periodNames = [...periods.keys()];

    const table = el("table", "po-table");
    const header = el("tr");
    header.appendChild(el("th", "po-course", "Vak"));
    for (const p of periodNames) header.appendChild(el("th", "po-head", p));
    header.appendChild(el("th", "po-head", "Totaal"));
    table.appendChild(header);

    const periodTotals = new Map(periodNames.map((p) => [p, { num: 0, den: 0 }]));
    let grandNum = 0;
    let grandDen = 0;

    for (const courseName of courseNames) {
      const tr = el("tr");
      tr.appendChild(el("th", "po-course", courseName));
      let subjNum = 0;
      let subjDen = 0;
      for (const p of periodNames) {
        let num = 0;
        let den = 0;
        const items = periods.get(p).get(courseName);
        if (items) {
          for (const item of items) {
            const s = parseScore(item.graphic && item.graphic.description);
            if (s) {
              num += s.num;
              den += s.den;
            }
          }
        }
        tr.appendChild(cellFor(num, den, threshold));
        subjNum += num;
        subjDen += den;
        periodTotals.get(p).num += num;
        periodTotals.get(p).den += den;
      }
      tr.appendChild(cellFor(subjNum, subjDen, threshold));
      grandNum += subjNum;
      grandDen += subjDen;
      table.appendChild(tr);
    }

    const totalRow = el("tr", "po-total-row");
    totalRow.appendChild(el("th", "po-course", "Totaal"));
    for (const p of periodNames) {
      const t = periodTotals.get(p);
      totalRow.appendChild(cellFor(t.num, t.den, threshold));
    }
    totalRow.appendChild(cellFor(grandNum, grandDen, threshold));
    table.appendChild(totalRow);
    return table;
  }

  function buildTrends(periods) {
    const trends = new Map();
    for (const period of periods.values()) {
      for (const [courseName, items] of period) {
        if (!trends.has(courseName)) trends.set(courseName, []);
        for (const item of items) {
          const s = parseScore(item.graphic && item.graphic.description);
          if (s) {
            trends.get(courseName).push({
              date: item.date,
              name: item.name,
              pct: s.num / s.den,
            });
          }
        }
      }
    }
    for (const list of trends.values()) list.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    return trends;
  }

  function trendView(trends, threshold) {
    const wrap = el("div", "po-trend");
    const courseNames = [...trends.keys()].sort();
    if (courseNames.length === 0) {
      wrap.appendChild(el("div", "po-loading", "Geen punten gevonden voor een trendgrafiek."));
      return wrap;
    }

    const chartHost = el("div", "po-chart");
    const select = el("select", "po-select");
    for (const name of courseNames) {
      const opt = el("option", undefined, name);
      opt.value = name;
      select.appendChild(opt);
    }

    function renderChart(courseName) {
      const points = trends.get(courseName);
      const W = 640;
      const H = 260;
      const PAD_L = 42;
      const PAD_B = 24;
      const PAD_T = 12;
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.classList.add("po-trend-svg");

      const plotW = W - PAD_L - 12;
      const plotH = H - PAD_T - PAD_B;
      const x = (i) => PAD_L + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
      const y = (p) => PAD_T + (1 - Math.min(1, Math.max(0, p))) * plotH;

      const mk = (tag, attrs, text) => {
        const e = document.createElementNS(svgNS, tag);
        for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
        if (text !== undefined) e.textContent = text;
        return e;
      };

      for (let g = 0; g <= 4; g++) {
        const gy = PAD_T + (g / 4) * plotH;
        svg.appendChild(mk("line", { x1: PAD_L, y1: gy, x2: W - 12, y2: gy, class: "po-grid-line" }));
        svg.appendChild(mk("text", { x: 8, y: gy + 4, class: "po-axis-text" }, (100 - g * 25) + "%"));
      }

      if (points.length > 1) {
        const path = points.map((p, i) => `${x(i)},${y(p.pct)}`).join(" ");
        svg.appendChild(mk("polyline", { points: path, class: "po-trend-line" }));
      }

      let sum = 0;
      const labelEvery = Math.max(1, Math.ceil(points.length / 8));
      points.forEach((p, i) => {
        sum += p.pct;
        svg.appendChild(mk("circle", {
          cx: x(i),
          cy: y(p.pct),
          r: 4,
          class: "po-point",
          style: `fill:${colorFor(p.pct)}`,
        }));
        if (i % labelEvery === 0) {
          svg.appendChild(mk("text", { x: x(i), y: H - 6, class: "po-axis-text", "text-anchor": "middle" }, (p.date || "").slice(0, 5)));
        }
      });

      const avg = sum / points.length;
      svg.appendChild(mk("line", {
        x1: PAD_L, y1: y(avg), x2: W - 12, y2: y(avg), class: "po-avg-line",
      }));
      svg.appendChild(mk("text", { x: W - 12, y: y(avg) - 5, class: "po-avg-text", "text-anchor": "end" },
        "gem. " + pct(Math.round(avg * 1000), 10)));

      chartHost.replaceChildren(svg);
    }

    select.addEventListener("change", () => renderChart(select.value));
    const picker = el("div", "po-picker");
    picker.appendChild(select);
    wrap.appendChild(picker);
    wrap.appendChild(chartHost);
    renderChart(courseNames[0]);
    return wrap;
  }

  async function openGrid() {
    const stored = await chrome.storage.local.get({
      lowThreshold: 0.5,
      greenAt: 68,
      yellowAt: 50,
      cGreen: "#2e7d32",
      cYellow: "#f9a825",
      cRed: "#d32f2f",
    });
    colorSettings = {
      greenAt: stored.greenAt / 100,
      yellowAt: stored.yellowAt / 100,
      cGreen: stored.cGreen,
      cYellow: stored.cYellow,
      cRed: stored.cRed,
    };
    const threshold = stored.lowThreshold;
    const existing = document.querySelector(".po-backdrop");
    if (existing) existing.remove();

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
      document.removeEventListener("keydown", escHandler);
    };
    const escHandler = (e) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", escHandler);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    try {
      const periods = buildData(await fetchEvaluations());
      loading.remove();

      const views = {
        Overzicht: summaryTable(periods, threshold),
        Trend: trendView(buildTrends(periods), threshold),
      };
      for (const [pname, period] of periods) {
        views[pname] = detailTable(period, threshold);
      }

      const ordered = [...periods.keys()].reverse();
      const pickerWrap = el("div", "po-picker");
      const select = el("select", "po-select");
      for (const name of [...ordered, "Overzicht", "Trend"]) {
        const opt = el("option", undefined, name);
        opt.value = name;
        select.appendChild(opt);
      }
      const gridWrap = el("div", "po-grid");
      gridWrap.appendChild(views[ordered[0] || "Overzicht"]);
      select.addEventListener("change", () => {
        gridWrap.replaceChildren(views[select.value]);
      });
      pickerWrap.appendChild(select);
      modal.appendChild(pickerWrap);
      modal.appendChild(gridWrap);

      const close = el("button", "po-close", "Sluiten");
      close.addEventListener("click", closeModal);
      modal.appendChild(close);

      modal.appendChild(
        el("div", "po-disclaimer",
          "Deze totalen kunnen afwijken van je werkelijke resultaten doordat niet altijd alle gegevens gekend zijn. Alles blijft op je eigen toestel.")
      );
    } catch (err) {
      loading.textContent = "Fout bij ophalen van resultaten: " + err.message;
    }
  }

  function addButton() {
    if (document.getElementById(BTN_ID)) return;
    const sidebar = document.querySelector(".sidebar-results > :first-child");
    const host = sidebar || document.querySelector("#smscMain");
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

  const mainObserver = new MutationObserver(() => addButton());
  const main = document.getElementById("smscMain");
  if (main) mainObserver.observe(main, { childList: true, subtree: false });
  addButton();
})();
