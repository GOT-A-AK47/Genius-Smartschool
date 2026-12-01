(() => {
  const CLASS = "puntenoverzicht-dark";

  function apply(enabled) {
    document.documentElement.classList.toggle(CLASS, !!enabled);
  }

  chrome.storage.sync.get({ darkMode: false }).then(({ darkMode }) => apply(darkMode));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.darkMode) apply(changes.darkMode.newValue);
  });
})();
