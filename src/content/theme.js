(() => {
  const CLASS = "puntenoverzicht-dark";
  const AUTO_FLAG = "poAutoDark";
  const DARK_BG = "#1f1f24";
  const DARK_TEXT = "#e6e6ea";

  // ---- Color helpers ----
  function parseColor(str) {
    const m = str.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }
  function luminance({ r, g, b }) {
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  // ---- Automatic dark mode: detects all light blocks on its own,
  //      regardless of the class names Smartschool uses ----
  function hasLightBackground(el) {
    let node = el;
    for (let i = 0; node && i < 10; i++, node = node.parentElement) {
      const c = parseColor(getComputedStyle(node).backgroundColor);
      if (c && c.a > 0.4 && luminance(c) > 0.82) return true;
    }
    return false;
  }

  function autoDarkElement(el) {
    if (el.closest(".po-backdrop, #puntenoverzicht-container, #genius-home-widget")) return;
    if (["IMG", "VIDEO", "CANVAS", "PICTURE", "SVG", "IFRAME"].includes(el.tagName)) return;

    const cs = getComputedStyle(el);
    const bg = parseColor(cs.backgroundColor);
    const saturated = bg && (Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b)) > 40;
    if (bg && bg.a > 0.4 && !saturated && luminance(bg) > 0.82 && el.dataset[AUTO_FLAG + "Bg"] !== "1") {
      el.dataset[AUTO_FLAG + "Bg"] = "1";
      el.style.backgroundColor = DARK_BG;
    }
    const fg = parseColor(cs.color);
    const fgSat = fg && (Math.max(fg.r, fg.g, fg.b) - Math.min(fg.r, fg.g, fg.b)) > 40;
    if (fg && !fgSat && luminance(fg) < 0.25 && !hasLightBackground(el) && el.dataset[AUTO_FLAG + "Fg"] !== "1") {
      el.dataset[AUTO_FLAG + "Fg"] = "1";
      el.style.color = DARK_TEXT;
    }
    const bc = parseColor(cs.borderColor);
    if (bc && luminance(bc) > 0.82 && el.dataset[AUTO_FLAG + "Bd"] !== "1") {
      el.dataset[AUTO_FLAG + "Bd"] = "1";
      el.style.borderColor = "#3a3a42";
    }
    // Light gradients (e.g. linear-gradient(white, #f5f5f5)) become dark
    const img = cs.backgroundImage;
    if (img && img.includes("gradient") && el.dataset[AUTO_FLAG + "Gr"] !== "1") {
      const m = img.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
      if (m) {
        const g = { r: +m[1], g_: +m[2], b: +m[3] };
        if ((0.2126 * g.r + 0.7152 * g.g_ + 0.0722 * g.b) / 255 > 0.7) {
          el.dataset[AUTO_FLAG + "Gr"] = "1";
          el.style.backgroundImage = "none";
        }
      }
    }
  }

  function autoDarkAll() {
    if (!document.documentElement.classList.contains(CLASS)) return;
    if (!document.body) return;
    autoDarkElement(document.body);
    for (const el of document.body.querySelectorAll("*")) autoDarkElement(el);
  }

  let scheduled = false;
  function scheduleAutoDark() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      autoDarkAll();
    }, 300);
  }

  function undoAutoDark() {
    for (const el of document.querySelectorAll("[data-po-auto-dark-bg], [data-po-auto-dark-fg], [data-po-auto-dark-bd], [data-po-auto-dark-gr]")) {
      el.style.backgroundColor = "";
      el.style.color = "";
      el.style.borderColor = "";
      el.style.backgroundImage = "";
      delete el.dataset[AUTO_FLAG + "Bg"];
      delete el.dataset[AUTO_FLAG + "Fg"];
      delete el.dataset[AUTO_FLAG + "Bd"];
    }
  }

  function applyDark(enabled) {
    const root = document.documentElement;
    root.classList.toggle(CLASS, !!enabled);
    if (enabled) {
      autoDarkAll();
    } else {
      undoAutoDark();
    }
  }

  // ---- Nav bar color & background ----
  let navStyleEl = null;
  function applyColors({ navColor, bgColor }, darkMode) {
    const root = document.documentElement;
    if (navColor) root.style.setProperty("--po-nav", navColor);
    if (navStyleEl) { navStyleEl.remove(); navStyleEl = null; }
    if (navColor && darkMode) {
      navStyleEl = document.createElement("style");
      navStyleEl.textContent = `.topnav, .topnav__menu, .topnav__menuitem, .topnav__btn, button:not([class*="po-"]), [class*="button"]:not([class*="po-"]), [class*="Button"]:not([class*="po-"]) { background-color: ${navColor} !important; color: #e6e6ea !important; }`;
      (document.head || document.documentElement).appendChild(navStyleEl);
    }
    if (bgColor && darkMode) root.style.setProperty("--po-bg-page", bgColor);
    if (!document.body) return;
    if (darkMode) {
      document.body.style.setProperty("background-color", bgColor, "important");
    } else {
      document.body.style.removeProperty("background-color");
    }
  }

  // ---- Profile picture ----
  function applyProfileImage(dataUrl) {
    if (!dataUrl || !document.body) return;
    const apply = () => {
      for (const img of document.querySelectorAll("img")) {
        const src = img.getAttribute("src") || "";
        const alt = (img.getAttribute("alt") || "").toLowerCase();
        const cls = typeof img.className === "string" ? img.className : "";
        const isAvatar =
          /avatar|profiel|profile|user/i.test(src) ||
          alt.includes("profiel") || alt.includes("avatar") ||
          /avatar|profiel/i.test(cls);
        if (isAvatar && img.dataset.poReplaced !== "1") {
          img.dataset.poReplaced = "1";
          img.dataset.poOriginal = src;
          img.src = dataUrl;
          img.srcset = "";
        }
      }
    };
    apply();
    new MutationObserver(apply).observe(document.body, { childList: true, subtree: true });
  }

  // ---- Startup ----
  chrome.storage.local.get({
    darkMode: false,
    navColor: "#26262c",
    bgColor: "#17171a",
    profileImage: null,
  }).then((settings) => {
    applyDark(settings.darkMode);
    applyColors(settings, settings.darkMode);
    applyProfileImage(settings.profileImage);
    if (settings.darkMode && document.body) {
      const mo = new MutationObserver(scheduleAutoDark);
      mo.observe(document.body, { childList: true, subtree: true });
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.darkMode) {
      applyDark(changes.darkMode.newValue);
      chrome.storage.local.get({ navColor: "#26262c", bgColor: "#17171a", darkMode: changes.darkMode.newValue })
        .then((s) => applyColors(s, s.darkMode));
    }
    if (changes.navColor || changes.bgColor) {
      chrome.storage.local.get({ navColor: "#26262c", bgColor: "#17171a", darkMode: false })
        .then((s) => applyColors(s, s.darkMode));
    }
    if (changes.profileImage) applyProfileImage(changes.profileImage.newValue);
  });
})();
