Viajar.journeyFarewell = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  let letters = [];
  let isPerched = false;
  let hasLanded = false;

  function splitTitle() {
    const title = ui.byId("farewellTitle");
    const text = title.textContent.trim();
    title.setAttribute("aria-label", text);
    letters = Array.from(text, function (letter) {
      const span = document.createElement("span");
      span.setAttribute("aria-hidden", "true");
      span.textContent = letter === " " ? " " : letter;
      return span;
    });
    title.replaceChildren(...letters);
  }

  function overshoot(value) {
    const left = value - 1;
    return 1 + 2.2 * left * left * left + 1.2 * left * left;
  }

  function raise(value) {
    letters.forEach(function (letter, index) {
      const start = .3 + index * .034;
      const rise = overshoot(scroll.range(value, start, start + .24));
      const lean = (index % 2 ? 9 : -7) * (1 - rise);
      letter.style.transform = `translate3d(0, ${((1 - rise) * 112).toFixed(2)}%, 0) rotate(${lean.toFixed(2)}deg)`;
    });
  }

  function shift(id, x, y) {
    ui.byId(id).style.transform = `translate3d(${x.toFixed(2)}vw, ${y.toFixed(2)}rem, 0)`;
  }

  function land(value) {
    isPerched = value > .975;
    ui.byId("farewellGralha").classList.toggle("is-perched", isPerched);
  }

  function paint(value) {
    const late = 1 - value;
    const night = scroll.smooth(scroll.range(value, .4, .95));
    const light = scroll.range(value, .7, .8);
    ui.byId("farewellSun").style.transform = `translate3d(0, ${(scroll.smooth(scroll.range(value, .1, 1)) * 24 - 6).toFixed(2)}rem, 0)`;
    ui.byId("farewellDusk").style.opacity = night.toFixed(3);
    ui.byId("farewellShade").style.opacity = (night * .62).toFixed(3);
    ui.byId("farewellLights").style.opacity = light.toFixed(3);
    shift("farewellRange", 0, late * 9);
    shift("farewellTree", 0, late * 12);
    shift("farewellHillBack", late * -4, late * 12);
    shift("farewellHome", 0, late * 14);
    shift("farewellLights", 0, late * 14);
    shift("farewellHillFront", late * 5, late * 16);
    raise(value);
    land(value);
  }

  function announce(previous, value) {
    [.36, .46, .56].forEach(function (at, index) {
      if (scroll.crossed(previous, value, at) > 0) scroll.cue("journey/plop", { rate: .86 + index * .1, gain: .6, pan: index * .4 - .4 }, 260);
    });
    if (scroll.crossed(previous, value, .75) > 0) scroll.cue("journey/tick", { pan: .6, gain: .9 }, 1200);
    if (scroll.crossed(previous, value, .82) > 0) scroll.cue("journey/owl", { pan: -.5, gain: .8 }, 9000);
    if (scroll.crossed(previous, value, .975) > 0) {
      scroll.cue("journey/wings", { pan: .2, gain: .7 }, 2500);
      scroll.cue("robin-1", { pan: .2, delay: .8 }, 4000);
      if (!hasLanded) Viajar.interactions.burst(ui.byId("farewellGralha"), 12, 70);
      hasLanded = true;
    }
  }

  function reach(height) {
    return Math.min(height, ui.byId("farewellScene").offsetHeight + scroll.state.height * .28);
  }

  function landing() {
    const rect = ui.byId("footer").getBoundingClientRect();
    return Math.min(scroll.state.total, rect.top + scroll.state.y + reach(rect.height) - scroll.state.height);
  }

  function perch() {
    const scene = ui.byId("farewellScene");
    const gralha = ui.byId("farewellGralha");
    const rect = scene.getBoundingClientRect();
    return { x: rect.left + gralha.offsetLeft + gralha.offsetWidth / 2, top: rect.top + scroll.state.y + gralha.offsetTop + gralha.offsetHeight / 2 };
  }

  function update(raw, rawPrevious, item) {
    if (scroll.isFlat()) {
      paint(1);
      return;
    }
    const full = Math.min(1, reach(item.height) / (scroll.state.height * 2));
    const value = scroll.clamp(raw / full);
    paint(value);
    announce(scroll.clamp(rawPrevious / full), value);
  }

  function watchSmoke() {
    const scene = ui.byId("farewellScene");
    new IntersectionObserver((entries) => scene.classList.toggle("is-live", entries[0].isIntersecting)).observe(scene);
  }

  function fill() {
    const list = ui.byId("footerRegions");
    list.replaceChildren(...Viajar.regions.map(function (region) {
      return ui.createElement("li", {}, [ui.createElement("a", { href: Viajar.routes.explore({ region: region.id }), text: region.name })]);
    }));
  }

  function init() {
    splitTitle();
    watchSmoke();
    scroll.track(ui.byId("footer"), { mode: "enter", span: 2, flatValue: 1, beats: [landing, () => scroll.state.total], dwell: 300, update: update });
    ui.byId("farewellTop").addEventListener("click", function () {
      scroll.go(0);
      ui.byId("main").focus({ preventScroll: true });
    });
  }

  return { init: init, fill: fill, perch: perch, landing: landing, isPerched: () => isPerched };
})();
