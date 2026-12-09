(function () {
  const root = document.documentElement;

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem("viajar:" + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && read("motionPaused", false) !== true) root.classList.add("intro-pending");

  const wantsSound = read("soundEffects", true) !== false || read("soundAmbience", true) !== false;
  if (!wantsSound || Number(read("soundVolume", 70)) === 0) return;
  root.classList.add("entry-pending");
  window.addEventListener("load", function () {
    setTimeout(function () {
      if (!window.Viajar || !window.Viajar.entry || !window.Viajar.entry.isStarted()) root.classList.remove("entry-pending");
    }, 1500);
  });
})();
