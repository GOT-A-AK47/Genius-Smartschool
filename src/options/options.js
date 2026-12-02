(() => {
  const $ = (id) => document.getElementById(id);
  const defaults = {
    darkMode: false,
    navColor: "#26262c",
    bgColor: "#17171a",
    showWidget: true,
    showAverages: true,
    showPercent: true,
  };
  let profileImage = null;
  let statusTimer = null;

  function flashStatus() {
    $("status").classList.add("show");
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => $("status").classList.remove("show"), 1200);
  }

  function save(changes) {
    chrome.storage.local.set(changes).then(flashStatus);
  }

  chrome.storage.local.get(defaults).then((settings) => {
    for (const key of Object.keys(defaults)) {
      const input = $(key);
      if (!input) continue;
      if (input.type === "checkbox") input.checked = settings[key];
      else input.value = settings[key];
    }
    profileImage = settings.profileImage || null;
    updatePreview();
  });

  function updatePreview() {
    const img = $("profilePreview");
    if (profileImage) {
      img.src = profileImage;
      img.style.display = "inline-block";
    } else {
      img.style.display = "none";
    }
  }

  $("darkMode").addEventListener("change", (e) => save({ darkMode: e.target.checked }));
  $("showPercent").addEventListener("change", (e) => save({ showPercent: e.target.checked }));

  $("navColor").addEventListener("input", (e) => save({ navColor: e.target.value }));
  $("bgColor").addEventListener("input", (e) => save({ bgColor: e.target.value }));

  $("profileImage").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      alert("Kies een afbeelding kleiner dan 512 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      profileImage = reader.result;
      save({ profileImage });
      updatePreview();
    };
    reader.readAsDataURL(file);
  });

  $("resetProfile").addEventListener("click", () => {
    profileImage = null;
    save({ profileImage: null });
    updatePreview();
  });
})();
