(() => {
  const DONE_FLAG = "puntenoverzicht-done";
  const PCT_CLASS = "po-pct";

  const parseScore = (text) => {
    const m = (text || "").match(/([\d,\.]+)\/([\d,\.]+)/);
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

  function loadColors() {
    return chrome.storage.local.get({
      greenAt: 68,
      yellowAt: 50,
      cGreen: "#2e7d32",
      cYellow: "#f9a825",
      cRed: "#d32f2f",
    }).then((s) => {
      colorSettings = {
        greenAt: s.greenAt / 100,
        yellowAt: s.yellowAt / 100,
        cGreen: s.cGreen,
        cYellow: s.cYellow,
        cRed: s.cRed,
      };
    });
  }

  function addPercentToCell(cell, threshold) {
    if (!cell || cell.dataset.poPct === "1") return;
    const s = parseScore(cell.textContent);
    if (!s) return;
    cell.dataset.poPct = "1";
    const span = document.createElement("span");
    span.className = PCT_CLASS;
    span.textContent = " (" + pct(s.num, s.den) + ")";
    span.style.color = colorFor(s.num / s.den);
    span.style.fontWeight = "bold";
    cell.appendChild(span);
  }

  function totalForList(threshold) {
    const container = document.querySelector(".courseEvals");
    if (!container || container.querySelector(`input[${DONE_FLAG}]`)) return;
    const marker = document.createElement("input");
    marker.type = "hidden";
    marker.setAttribute(DONE_FLAG, "1");
    container.prepend(marker);

    let num = 0;
    let den = 0;
    for (const row of container.children) {
      const cell = row.querySelector(".evalpoint");
      addPercentToCell(cell, threshold);
      const s = parseScore(cell && cell.textContent);
      if (s) {
        num += s.num;
        den += s.den;
      }
    }
    if (den === 0) return;

    const div = document.createElement("div");
    div.className = "evals_eval cf";
    const data = document.createElement("div");
    data.className = "eval_data";
    const info = document.createElement("div");
    info.className = "eval_info grades";
    const title = document.createElement("div");
    title.className = "eval_title titleOnly";
    title.textContent = "  Totaal: " + pct(num, den);
    title.style.color = colorFor(num / den);
    title.style.fontWeight = "bold";
    info.appendChild(title);
    data.appendChild(info);
    div.appendChild(data);
    container.prepend(div);
  }

  function totalsForGrid(threshold) {
    const grid = document.querySelector("#gridview");
    if (!grid || grid.querySelector(`input[${DONE_FLAG}]`)) return;
    const marker = document.createElement("input");
    marker.type = "hidden";
    marker.setAttribute(DONE_FLAG, "1");
    grid.prepend(marker);

    for (const row of grid.querySelectorAll(".grid_course_evals")) {
      if (row.parentElement.querySelector(`input[${DONE_FLAG}]`)) continue;
      let num = 0;
      let den = 0;
      for (const cell of row.children) {
        addPercentToCell(cell, threshold);
        const s = parseScore(cell.textContent);
        if (s) {
          num += s.num;
          den += s.den;
        }
      }
      if (den === 0) continue;
      const cell = document.createElement("div");
      cell.className = "course_eval_cell";
      cell.textContent = pct(num, den);
      cell.style.fontWeight = "bold";
      cell.style.color = colorFor(num / den);
      row.appendChild(cell);
    }
  }

  let showPercent = true;
  chrome.storage.local.get({ showPercent: true, lowThreshold: 0.5 }).then((settings) => {
    showPercent = settings.showPercent;
  });

  function run() {
    const main = document.getElementById("smscMain");
    if (!main) return;
    loadColors().then(() => chrome.storage.local.get({ showPercent: true, lowThreshold: 0.5 })).then((settings) => {
      if (settings.showPercent) {
        for (const cell of main.querySelectorAll(".evalpoint")) {
          addPercentToCell(cell, settings.lowThreshold);
        }
      }
      totalsForGrid(settings.lowThreshold);
      totalForList(settings.lowThreshold);
    });
  }

  const main = document.getElementById("smscMain");
  if (main) {
    const observer = new MutationObserver(run);
    observer.observe(main, { attributes: true, childList: true, subtree: true });
    run();
  }
})();
