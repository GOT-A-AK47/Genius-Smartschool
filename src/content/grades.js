(() => {
  const DONE_FLAG = "puntenoverzicht-done";
  const parseScore = (text) => {
    const m = (text || "").match(/([\d,\.]+)\/([\d,\.]+)/);
    if (!m) return null;
    const num = parseFloat(m[1].replace(",", "."));
    const den = parseFloat(m[2].replace(",", "."));
    if (!isFinite(num) || !isFinite(den) || den === 0) return null;
    return { num, den };
  };
  const pct = (num, den) => (Math.round((num / den) * 1000) / 10).toString() + "%";

  function totalForList() {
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
    info.appendChild(title);
    data.appendChild(info);
    div.appendChild(data);
    container.prepend(div);
  }

  function totalsForGrid() {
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
      if (num / den < 0.5) cell.classList.add("isLow");
      row.appendChild(cell);
    }
  }

  function run() {
    const main = document.getElementById("smscMain");
    if (!main) return;
    totalsForGrid();
    totalForList();
  }

  const main = document.getElementById("smscMain");
  if (main) {
    const observer = new MutationObserver(run);
    observer.observe(main, { attributes: true, childList: true, subtree: true });
    run();
  }
})();
