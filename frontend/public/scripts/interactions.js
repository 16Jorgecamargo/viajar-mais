Viajar.interactions = (function () {
  const motion = Viajar.motion;
  const petalColors = ["#7f88d8", "#97a0ea", "#6b74c4", "#aab2f2", "#e2510d"];

  function burst(origin, count, reach) {
    if (!motion.isEnabled()) return;
    const rect = origin.getBoundingClientRect();
    const layer = origin.closest("dialog") || document.body;
    for (let index = 0; index < count; index += 1) {
      const petal = document.createElement("span");
      const angle = index / count * Math.PI * 2 + Math.random() * .5;
      const distance = reach * (.6 + Math.random() * .6);
      const size = 8 + Math.random() * 9;
      petal.className = "petal";
      petal.style.left = rect.left + rect.width / 2 + "px";
      petal.style.top = rect.top + rect.height / 2 + "px";
      petal.style.width = size + "px";
      petal.style.height = size * 1.25 + "px";
      petal.style.background = petalColors[index % petalColors.length];
      layer.append(petal);
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      const animation = petal.animate([
        { transform: "translate(-50%, -50%) scale(.2) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1) rotate(${140 + angle * 60}deg)`, opacity: 1, offset: .45, easing: "cubic-bezier(.4, 0, 1, .6)" },
        { transform: `translate(calc(-50% + ${x * 1.25}px), calc(-50% + ${y + reach * 1.5}px)) scale(.7) rotate(${320 + angle * 90}deg)`, opacity: 0 }
      ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.12, .8, .3, 1)" });
      animation.onfinish = () => petal.remove();
      animation.oncancel = () => petal.remove();
    }
  }

  function swapText(element, text) {
    if (element.textContent === text) return;
    const isFirst = element.textContent === "";
    element.textContent = text;
    if (isFirst) return;
    motion.play(element, [
      { opacity: 0, transform: "translateY(.7em)" },
      { opacity: 1, transform: "translateY(0)" }
    ], { duration: 320, easing: Viajar.intro.smooth });
  }

  function captureRects(elements) {
    const rects = new Map();
    elements.forEach((element) => rects.set(element, element.getBoundingClientRect()));
    return rects;
  }

  function flip(elements, previousRects) {
    let entering = 0;
    elements.forEach(function (element) {
      const before = previousRects.get(element);
      const after = element.getBoundingClientRect();
      if (before) {
        const deltaX = before.left - after.left;
        if (Math.abs(deltaX) < 2) return;
        motion.play(element, [{ translate: deltaX + "px 0" }, { translate: "0 0" }], { duration: 620, easing: Viajar.intro.smooth });
        return;
      }
      motion.play(element, [
        { opacity: 0, transform: "perspective(900px) rotateX(-80deg)" },
        { opacity: 1, offset: .25 },
        { opacity: 1, transform: "perspective(900px) rotateX(0deg)" }
      ], { duration: 950, delay: entering * 70, easing: Viajar.intro.spring });
      entering += 1;
    });
  }

  function expandFrom(dialog, origin) {
    if (!origin || !motion.isEnabled()) return;
    const from = origin.getBoundingClientRect();
    const to = dialog.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    motion.play(dialog, [
      { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: .3 },
      { opacity: 1, offset: .4 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 }
    ], { duration: 520, easing: Viajar.intro.smooth });
  }

  function tiltCard(event) {
    const card = event.target.closest(".card");
    if (!card || event.pointerType === "touch" || !motion.isEnabled()) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.setProperty("--tilt-x", (-y * 9).toFixed(2) + "deg");
    card.style.setProperty("--tilt-y", (x * 11).toFixed(2) + "deg");
    card.style.setProperty("--shift-x", (-x * 1.6).toFixed(2) + "rem");
    card.style.setProperty("--shift-y", (-y * 1).toFixed(2) + "rem");
    card.style.setProperty("--glare-x", (x * 100 + 50).toFixed(0) + "%");
    card.style.setProperty("--glare-y", (y * 100 + 50).toFixed(0) + "%");
  }

  function releaseCard(event) {
    const card = event.target.closest(".card");
    if (!card || card.contains(event.relatedTarget)) return;
    ["--tilt-x", "--tilt-y", "--shift-x", "--shift-y"].forEach((name) => card.style.removeProperty(name));
  }

  function bindNavHighlight() {
    const list = document.querySelector(".nav-list");
    const highlight = document.querySelector(".nav-highlight");
    function moveTo(item) {
      const isActive = item.classList.contains("is-active");
      highlight.style.transform = "translateY(" + item.parentElement.offsetTop + "px)";
      highlight.classList.toggle("is-visible", !isActive);
    }
    function hide() {
      highlight.classList.remove("is-visible");
    }
    list.addEventListener("pointerover", function (event) {
      const item = event.target.closest(".nav-item");
      if (item) moveTo(item);
    });
    list.addEventListener("focusin", (event) => moveTo(event.target.closest(".nav-item")));
    list.addEventListener("pointerleave", hide);
    list.addEventListener("focusout", hide);
  }

  function moveTabSlab() {
    const slab = document.querySelector(".tab-slab");
    const selected = document.querySelector(".tab.is-selected");
    slab.style.left = selected.offsetLeft + "px";
    slab.style.width = selected.offsetWidth + "px";
  }

  function bindTabSlab() {
    moveTabSlab();
    window.addEventListener("resize", moveTabSlab);
    if (document.fonts) document.fonts.ready.then(moveTabSlab);
  }

  function bindSubmitArrow() {
    const button = document.querySelector(".search-submit");
    button.addEventListener("click", function () {
      motion.play(button.querySelector(".icon"), [
        { transform: "translateX(0)", opacity: 1 },
        { transform: "translateX(3.4rem)", opacity: 0, offset: .4 },
        { transform: "translateX(-3rem)", opacity: 0, offset: .41 },
        { transform: "translateX(0)", opacity: 1 }
      ], { duration: 620, easing: "cubic-bezier(.5, 0, .2, 1)" });
    });
  }

  function hopSeeds() {
    document.querySelectorAll(".seed-back-motion, .seed-front-motion").forEach(function (seed, index) {
      if (motion.isEnabled()) Viajar.sound.play("seed", { delay: .61 + index * .11, rate: index ? 1.12 : 1, pan: Viajar.sound.panFor(seed) });
      motion.play(seed, [
        { translate: "0 0", rotate: "0deg" },
        { translate: "0 -4.6rem", rotate: index ? "-16deg" : "20deg", offset: .35, easing: "cubic-bezier(.4, 0, 1, .5)" },
        { translate: "0 0", rotate: "0deg", offset: .68 },
        { translate: "0 -1.2rem", rotate: "0deg", offset: .82 },
        { translate: "0 0", rotate: "0deg" }
      ], { duration: 900, delay: index * 110, easing: "cubic-bezier(.1, .7, .4, 1)" });
    });
  }

  function celebrateItinerary() {
    Viajar.wind.swingTag(55);
    hopSeeds();
    burst(document.getElementById("createItineraryButton"), 22, 120);
  }

  function init() {
    const track = document.getElementById("cardTrack");
    track.addEventListener("pointermove", tiltCard, { passive: true });
    track.addEventListener("pointerout", releaseCard, { passive: true });
    document.querySelector(".luggage-tag").addEventListener("pointerenter", function (event) {
      if (event.pointerType !== "touch") Viajar.wind.swingTag(14);
    });
    bindNavHighlight();
    bindTabSlab();
    bindSubmitArrow();
  }

  return {
    init: init,
    burst: burst,
    swapText: swapText,
    captureRects: captureRects,
    flip: flip,
    expandFrom: expandFrom,
    moveTabSlab: moveTabSlab,
    celebrateItinerary: celebrateItinerary
  };
})();
