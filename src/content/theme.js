(() => {
  const CLASS = "puntenoverzicht-dark";
  const NAV_VARS = ["--po-nav", "--po-nav-fg", "--po-bg-page"];

  function applyDark(enabled) {
    document.documentElement.classList.toggle(CLASS, !!enabled);
  }

  function applyColors({ navColor, bgColor }) {
    const root = document.documentElement;
    if (navColor) root.style.setProperty("--po-nav", navColor);
    if (bgColor) root.style.setProperty("--po-bg-page", bgColor);
    document.body.style.setProperty("background-color", bgColor, "important");
  }

  function applyProfileImage(dataUrl) {
    if (!dataUrl) return;
    const apply = () => {
      for (const img of document.querySelectorAll("img")) {
        const src = img.getAttribute("src") || "";
        const alt = (img.getAttribute("alt") || "").toLowerCase();
        const cls = img.className || "";
        const isAvatar =
          /avatar|profiel|profile|user/i.test(src) ||
          alt.includes("profiel") || alt.includes("avatar") ||
          typeof cls === "string" && /avatar|profiel/i.test(cls);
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

  chrome.storage.local.get({
    darkMode: false,
    navColor: "#26262c",
    bgColor: "#17171a",
    profileImage: null,
  }).then((settings) => {
    if (document.documentElement) applyDark(settings.darkMode);
    applyColors(settings);
    applyProfileImage(settings.profileImage);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (changes.darkMode) applyDark(changes.darkMode.newValue);
    if (changes.navColor || changes.bgColor) {
      chrome.storage.local.get({ navColor: "#26262c", bgColor: "#17171a" })
        .then(applyColors);
    }
    if (changes.profileImage) applyProfileImage(changes.profileImage.newValue);
  });
})();
