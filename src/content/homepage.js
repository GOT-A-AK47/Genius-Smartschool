(() => {
  const WIDGET_ID = "genius-home-widget";
  const LINKS = [
    { href: "/results", label: "Resultaten", icon: "📊" },
    { href: "/Grades", label: "Punten", icon: "📝" },
    { href: "/agenda", label: "Agenda", icon: "📅" },
    { href: "/messages", label: "Berichten", icon: "✉️" },
    { href: "/SmartschoolSpace/taken", label: "Taken", icon: "✅" },
  ];

  const parseScore = (desc) => {
    const m = (desc || "").match(/^([\d,\.]+)\/([\d,\.]+)$/);
    if (!m) return null;
    const num = parseFloat(m[1].replace(",", "."));
    const den = parseFloat(m[2].replace(",", "."));
    if (!isFinite(num) || !isFinite(den) || den === 0) return null;
    return { num, den };
  };

  async function computeAverages() {
    try {
      const res = await fetch("/results/api/v1/evaluations?itemsOnPage=500", {
        credentials: "same-origin",
      });
      if (!res.ok) return null;
      const results = await res.json();
      const totals = new Map();
      for (const r of results) {
        if (!r || r.type !== "normal") continue;
        const s = parseScore(r.graphic && r.graphic.description);
        if (!s) continue;
        for (const course of r.courses || []) {
          if (!totals.has(course.name)) totals.set(course.name, { num: 0, den: 0 });
          const t = totals.get(course.name);
          t.num += s.num;
          t.den += s.den;
        }
      }
      return totals;
    } catch {
      return null;
    }
  }

  function colorFor(frac, s) {
    if (frac >= s.greenAt / 100) return s.cGreen;
    if (frac >= s.yellowAt / 100) return s.cYellow;
    return s.cRed;
  }

  async function render() {
    const settings = await chrome.storage.local.get({
      showWidget: true,
      showAverages: true,
      lowThreshold: 0.5,
      greenAt: 68,
      yellowAt: 50,
      cGreen: "#2e7d32",
      cYellow: "#f9a825",
      cRed: "#d32f2f",
    });
    if (!settings.showWidget) return;

    const main = document.getElementById("smscMain");
    if (!main || document.getElementById(WIDGET_ID)) return;

    const widget = document.createElement("div");
    widget.id = WIDGET_ID;

    const title = document.createElement("div");
    title.className = "genius-widget-title";
    title.textContent = "Genius";
    widget.appendChild(title);

    const links = document.createElement("div");
    links.className = "genius-widget-links";
    for (const link of LINKS) {
      const a = document.createElement("a");
      a.href = link.href;
      a.className = "genius-widget-link";
      a.textContent = link.icon + " " + link.label;
      links.appendChild(a);
    }
    widget.appendChild(links);

    if (settings.showAverages) {
      const averages = await computeAverages();
      if (averages && averages.size > 0) {
        const wrap = document.createElement("div");
        wrap.className = "genius-widget-averages";
        const heading = document.createElement("div");
        heading.className = "genius-widget-subtitle";
        heading.textContent = "Gemiddelde per vak";
        wrap.appendChild(heading);
        const badges = document.createElement("div");
        badges.className = "genius-widget-badges";
        const sorted = [...averages.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        for (const [course, t] of sorted) {
          const pct = Math.round((t.num / t.den) * 1000) / 10;
          const badge = document.createElement("span");
          badge.className = "genius-badge";
          badge.appendChild(document.createTextNode(course + " "));
          const strong = document.createElement("strong");
          strong.textContent = pct + "%";
          strong.style.color = colorFor(pct / 100, settings);
          badge.appendChild(strong);
          badges.appendChild(badge);
        }
        wrap.appendChild(badges);
        widget.appendChild(wrap);
      }
    }

    main.prepend(widget);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
