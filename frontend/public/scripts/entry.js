Viajar.entry = (function () {
  const root = document.documentElement;
  const ui = Viajar.ui;
  const panel = ui.byId("entry");
  const openingSounds = ["tab", "open", "waterfalls", "robin-2", "flick", "buckle", "seed", "ambience"];
  const silentClip = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQIAAAAAAA==";
  let started = false;
  let prepared = Promise.resolve();

  function wait(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  function canAutoplay() {
    const attempt = new Audio(silentClip).play();
    if (!attempt) return Promise.resolve(false);
    return Promise.race([attempt.then(() => true, () => false), wait(500).then(() => false)]);
  }

  function setBackgroundInert(isInert) {
    Array.from(document.body.children).forEach(function (element) {
      if (element !== panel && element.tagName !== "SCRIPT") element.inert = isInert;
    });
  }

  function finish() {
    root.classList.remove("entry-pending");
    panel.classList.remove("is-ready");
  }

  function playOpening() {
    Viajar.sound.play("tab", { rate: .62, gain: 1.1 });
    Viajar.sound.play("open", { rate: .8, gain: .9, delay: .12 });
    Viajar.sound.play("waterfalls", { gain: .9, delay: .3 });
    Viajar.sound.play("robin-2", { gain: .8, delay: 1.5, pan: .4 });
  }

  function lift(onEnter) {
    setBackgroundInert(false);
    playOpening();
    onEnter();
    if (!Viajar.motion.isEnabled()) {
      finish();
      return;
    }
    const sheets = Array.from(panel.querySelectorAll(".entry-sheet"));
    const lifts = sheets.map(function (sheet, index) {
      return sheet.animate([
        { transform: "translateY(0) rotate(0)" },
        { transform: "translateY(-118%) rotate(" + (index % 2 ? 1.5 : -1.5) + "deg)" }
      ], { duration: 1050, delay: (sheets.length - 1 - index) * 130, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "both" }).finished;
    });
    Promise.allSettled(lifts).then(finish);
  }

  function enter(withSound, onEnter) {
    if (!withSound) {
      Viajar.sound.update("effects", false);
      Viajar.sound.update("ambience", false);
    }
    Viajar.sound.hold(false);
    Promise.race([prepared, wait(withSound ? 600 : 0)]).then(function () {
      lift(onEnter);
      ui.byId("main").focus({ preventScroll: true });
    });
  }

  function askPermission(onEnter) {
    const buttons = [ui.byId("entrySound"), ui.byId("entryQuiet")];
    setBackgroundInert(true);
    panel.classList.add("is-ready");
    buttons.forEach(function (button, index) {
      button.addEventListener("click", function () {
        buttons.forEach((other) => { other.disabled = true; });
        enter(index === 0, onEnter);
      }, { once: true });
    });
    function onKey(event) {
      if (event.key !== "Escape" || buttons[1].disabled) return;
      document.removeEventListener("keydown", onKey);
      buttons[1].click();
    }
    document.addEventListener("keydown", onKey);
    buttons.forEach(function (button) {
      button.addEventListener("click", () => document.removeEventListener("keydown", onKey), { once: true });
    });
    buttons[0].focus({ preventScroll: true });
  }

  function start(onEnter) {
    started = true;
    if (!root.classList.contains("entry-pending")) {
      onEnter();
      return;
    }
    Viajar.sound.hold(true);
    prepared = Viajar.sound.prepare(openingSounds);
    canAutoplay().then(function (allowed) {
      if (!allowed) {
        askPermission(onEnter);
        return;
      }
      Promise.race([prepared, wait(1200)]).then(function () {
        Viajar.sound.hold(false);
        lift(onEnter);
      });
    });
  }

  return { start: start, isStarted: () => started };
})();
