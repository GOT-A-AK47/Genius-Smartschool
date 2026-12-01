(() => {
  const dark = document.getElementById("darkMode");
  const threshold = document.getElementById("lowThreshold");

  chrome.storage.sync.get({ darkMode: false, lowThreshold: 0.5 }).then((settings) => {
    dark.checked = settings.darkMode;
    threshold.value = settings.lowThreshold;
  });

  dark.addEventListener("change", () => {
    chrome.storage.sync.set({ darkMode: dark.checked });
  });

  threshold.addEventListener("change", () => {
    const value = parseFloat(threshold.value);
    if (isFinite(value) && value >= 0 && value <= 1) {
      chrome.storage.sync.set({ lowThreshold: value });
    }
  });
})();
