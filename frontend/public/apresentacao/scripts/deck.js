(function () {
  const root = document.documentElement;
  const deck = document.getElementById("deck");
  const slides = Array.from(deck.querySelectorAll(".slide"));
  const curtain = document.getElementById("curtain");
  const controls = document.getElementById("controls");
  const counter = document.getElementById("counter");
  const trail = document.getElementById("trail");
  const trailTip = document.getElementById("trailTip");
  const toast = document.getElementById("toast");
  const soundButton = document.getElementById("sound");
  const entry = document.getElementById("entry");
  const effects = Deck.effects;
  const sound = Deck.sound;
  const timers = new Set();
  const trainStops = [-900, -582, -241, 100, 441, 782];
  let index = 0;
  let step = 0;
  let busy = false;
  let started = false;
  let hideTimer = 0;
  let cycleTimer = 0;

  function later(callback, delay) {
    const id = setTimeout(function () {
      timers.delete(id);
      callback();
    }, delay);
    timers.add(id);
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers.clear();
    clearInterval(cycleTimer);
  }

  function fit() {
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    root.style.setProperty("--scale", scale.toFixed(4));
  }

  function cue(element, delay) {
    const name = element.dataset.cue;
    if (name) later(() => sound.play(name), delay + 60);
  }

  function countUp(element, delay) {
    const target = Number(element.dataset.count);
    element.textContent = effects.isEnabled() ? "0" : String(target);
    if (!effects.isEnabled()) return;
    later(function () {
      const start = performance.now();
      const duration = 1300;
      let lastTick = 0;
      function frame(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = String(Math.round(target * eased));
        if (now - lastTick > 90 && progress < 1) {
          lastTick = now;
          sound.play("journey/tick", { gain: .5, rate: .9 + progress * .4 });
        }
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, delay);
  }

  function moveTrain(slide, stop, duration) {
    const train = slide.querySelector("[data-train]");
    if (!train) return;
    const from = getComputedStyle(train).translate.split(" ")[0] || "-1000px";
    const to = trainStops[stop] + "px";
    if (!effects.isEnabled()) {
      train.style.translate = to + " 0";
      return;
    }
    train.animate([{ translate: from + " 0" }, { translate: to + " 0" }], { duration: duration, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "forwards" }).finished.then(function () {
      train.style.translate = to + " 0";
    }).catch(() => undefined);
    const puffs = Math.max(2, Math.round(duration / 260));
    for (let puff = 0; puff < puffs; puff += 1) later(() => sound.play("journey/chuff-" + ((puff % 4) + 1)), puff * 260);
  }

  function resetSlide(slide) {
    effects.cancelAll(slide);
    Deck.flight.land(slide);
    slide.querySelectorAll("[data-step]").forEach(function (element) {
      element.style.opacity = "";
    });
    const train = slide.querySelector("[data-train]");
    if (train) train.style.translate = "";
    const seasons = slide.querySelectorAll("[data-cycle] img");
    seasons.forEach((image, position) => image.classList.toggle("is-current", position === 0));
  }

  function enterSlide(slide) {
    slide.querySelectorAll("[data-split]").forEach(function (title) {
      effects.split(title);
      const at = Number(title.dataset.at || 0);
      title.querySelectorAll(".split-letter").forEach(function (letter, position) {
        effects.play(letter, "letter", at + position * 32);
      });
      cue(title, at + 120);
    });
    slide.querySelectorAll("[data-fx]").forEach(function (element) {
      const at = Number(element.dataset.at || 0);
      effects.play(element, element.dataset.fx, at, "backwards", Number(element.dataset.dur || 0));
      cue(element, at);
    });
    slide.querySelectorAll("[data-count]").forEach(function (element) {
      const holder = element.closest("[data-at]");
      countUp(element, Number(holder ? holder.dataset.at : 0) + 250);
    });
    slide.querySelectorAll("[data-flight]").forEach((holder) => Deck.flight.launch(holder));
    const cycle = slide.querySelector("[data-cycle]");
    if (cycle) {
      const images = Array.from(cycle.querySelectorAll("img"));
      let current = 0;
      later(() => sound.play(images[0].dataset.cue), 600);
      cycleTimer = setInterval(function () {
        images[current].classList.remove("is-current");
        current = (current + 1) % images.length;
        images[current].classList.add("is-current");
        sound.play(images[current].dataset.cue);
      }, Number(cycle.dataset.cycle));
    }
    if (slide.querySelector("[data-train]")) {
      later(function () {
        sound.play("journey/horn");
        moveTrain(slide, 0, 1600);
      }, 500);
    }
    sound.bed(slide.dataset.bed);
  }

  function stepsOf(slide) {
    return Array.from(new Set(Array.from(slide.querySelectorAll("[data-step]")).map((element) => Number(element.dataset.step)))).sort((a, b) => a - b);
  }

  function revealStep(slide, number) {
    const elements = slide.querySelectorAll('[data-step="' + number + '"]');
    elements.forEach(function (element, position) {
      if (element.classList.contains("journey-stamp")) {
        effects.reveal(element, "stamp", 500);
        later(() => sound.play("stamp", { gain: 1.2 }), 560);
      } else if (element.classList.contains("station")) {
        effects.reveal(element, "pop", 650);
        later(() => sound.play("journey/plop"), 700);
      } else {
        effects.reveal(element, "rise", 900 + position * 120);
      }
    });
    const train = slide.querySelector("[data-train]");
    if (!train) return;
    if (number < trainStops.length) {
      moveTrain(slide, number, 900);
      return;
    }
    later(() => sound.play("journey/horn", { gain: .8 }), 100);
    if (!effects.isEnabled()) return;
    train.animate([{ translate: getComputedStyle(train).translate }, { translate: "2100px 0" }], { duration: 1600, easing: "cubic-bezier(.5, 0, .7, 1)", fill: "forwards" });
    for (let puff = 0; puff < 6; puff += 1) later(() => sound.play("journey/chuff-" + ((puff % 4) + 1)), puff * 230);
  }

  function updateChrome() {
    counter.textContent = index + 1 + " / " + slides.length;
    trail.style.setProperty("--progress", (index / (slides.length - 1)).toFixed(4));
    trail.setAttribute("aria-valuenow", String(index + 1));
    trail.setAttribute("aria-valuetext", index + 1 + " de " + slides.length + ": " + slides[index].dataset.title);
    document.title = slides[index].dataset.title + " | Viajar+";
    history.replaceState(null, "", "#" + (index + 1));
  }

  function show(target, animate) {
    clearTimers();
    slides.forEach(function (slide, position) {
      if (position !== target) {
        slide.classList.remove("is-active");
        resetSlide(slide);
      }
    });
    index = target;
    step = 0;
    slides[index].classList.add("is-active");
    updateChrome();
    if (animate !== false) enterSlide(slides[index]);
  }

  function sweep(target, direction) {
    if (busy || target === index || target < 0 || target >= slides.length) return;
    if (!effects.isEnabled()) {
      show(target);
      return;
    }
    busy = true;
    sound.play(direction > 0 ? "journey/page" : "journey/sheet", { gain: .9 });
    const hills = Array.from(curtain.children);
    const travel = direction > 0 ? ["0 0", "0 -118vh", "0 -126vh", "0 -262vh"] : ["0 -262vh", "0 -126vh", "0 -118vh", "0 0"];
    let swapped = false;
    hills.forEach(function (hill, position) {
      const order = direction > 0 ? position : hills.length - 1 - position;
      hill.animate([
        { translate: travel[0] },
        { translate: travel[1], offset: .42 },
        { translate: travel[2], offset: .58 },
        { translate: travel[3] }
      ], { duration: 1250, delay: order * 70, easing: "cubic-bezier(.45, 0, .4, 1)", fill: "none" });
    });
    setTimeout(function () {
      swapped = true;
      show(target);
    }, 640);
    setTimeout(function () {
      if (!swapped) show(target);
      busy = false;
    }, 1300);
  }

  function next() {
    const slide = slides[index];
    const steps = stepsOf(slide);
    if (step < steps.length) {
      step += 1;
      revealStep(slide, steps[step - 1]);
      return;
    }
    sweep(index + 1, 1);
  }

  function previous() {
    sweep(index - 1, -1);
  }

  function wake() {
    controls.classList.add("is-visible");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (!dragging) controls.classList.remove("is-visible");
    }, 2400);
  }

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function toggleFullscreen() {
    if (fullscreenElement()) {
      const leave = document.exitFullscreen || document.webkitExitFullscreen;
      if (leave) leave.call(document);
      return;
    }
    const target = document.documentElement;
    const enter = target.requestFullscreen || target.webkitRequestFullscreen;
    if (!enter) {
      notify("Este navegador não permite tela cheia aqui. Use o atalho do sistema (⌃⌘F no Mac, F11 no Windows).");
      return;
    }
    let request;
    try {
      request = enter.call(target, { navigationUI: "hide" });
    } catch (error) {
      request = Promise.reject(error);
    }
    Promise.resolve(request).catch(function () {
      notify("O navegador recusou a tela cheia. Abra a apresentação numa aba própria ou use ⌃⌘F no Mac, F11 no Windows.");
    });
  }

  function slideAt(clientX) {
    const box = trail.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    return Math.round(ratio * (slides.length - 1));
  }

  function previewTrail(target) {
    trail.style.setProperty("--progress", (target / (slides.length - 1)).toFixed(4));
    trailTip.textContent = target + 1 + " · " + slides[target].dataset.title;
  }

  function goTo(target) {
    if (target === index) {
      updateChrome();
      return;
    }
    sweep(target, target > index ? 1 : -1);
    if (busy) return;
    updateChrome();
  }

  let dragging = false;
  let dragTarget = 0;

  trail.addEventListener("pointerdown", function (event) {
    if (!started) return;
    event.preventDefault();
    dragging = true;
    trail.setPointerCapture(event.pointerId);
    trail.classList.add("is-dragging");
    dragTarget = slideAt(event.clientX);
    previewTrail(dragTarget);
    sound.play("journey/pin", { gain: .6 });
  });

  trail.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    wake();
    const target = slideAt(event.clientX);
    if (target === dragTarget) return;
    dragTarget = target;
    previewTrail(target);
    sound.play("journey/tick", { gain: .45, rate: .9 + target / slides.length * .4 });
  });

  function endDrag(event) {
    if (!dragging) return;
    dragging = false;
    trail.classList.remove("is-dragging");
    if (trail.hasPointerCapture(event.pointerId)) trail.releasePointerCapture(event.pointerId);
    goTo(dragTarget);
  }

  trail.addEventListener("pointerup", endDrag);
  trail.addEventListener("pointercancel", endDrag);

  trail.addEventListener("keydown", function (event) {
    if (!started) return;
    const moves = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    event.stopPropagation();
    goTo(Math.min(slides.length - 1, Math.max(0, index + moves[event.key])));
  });

  document.addEventListener("fullscreenchange", fit);
  document.addEventListener("webkitfullscreenchange", fit);

  function setSound(value) {
    sound.setEnabled(value).then(function (enabled) {
      soundButton.setAttribute("aria-pressed", String(enabled));
      soundButton.setAttribute("aria-label", enabled ? "Desligar som" : "Ligar som");
      if (enabled) sound.bed(slides[index].dataset.bed);
    });
  }

  function begin(withSound) {
    if (started) return;
    started = true;
    const ready = withSound ? sound.start() : Promise.resolve(false);
    ready.catch(() => false).then(function (enabled) {
      soundButton.setAttribute("aria-pressed", String(Boolean(enabled)));
      soundButton.setAttribute("aria-label", enabled ? "Desligar som" : "Ligar som");
      entry.classList.add("is-leaving");
      if (enabled) sound.play("open");
      root.classList.remove("is-booting");
      setTimeout(() => show(index), 450);
      setTimeout(() => entry.remove(), 1300);
      wake();
    });
  }

  function initialIndex() {
    const value = Number(location.hash.replace("#", ""));
    return value >= 1 && value <= slides.length ? value - 1 : 0;
  }

  document.addEventListener("keydown", function (event) {
    if (!started) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (key === "ArrowRight" || key === "PageDown" || key === " " || key === "Enter") {
      if (key === "Enter" && event.target.closest("button")) return;
      if (key === " " && event.target.closest("button")) event.target.blur();
      event.preventDefault();
      next();
    } else if (key === "ArrowLeft" || key === "PageUp" || key === "Backspace") {
      event.preventDefault();
      previous();
    } else if (key === "Home") {
      sweep(0, -1);
    } else if (key === "End") {
      sweep(slides.length - 1, 1);
    } else if (key === "f" || key === "F") {
      toggleFullscreen();
    } else if (key === "m" || key === "M") {
      setSound(!sound.isEnabled());
    }
  });

  let touchStart = null;
  document.addEventListener("touchstart", (event) => { touchStart = event.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", function (event) {
    if (touchStart === null || !started) return;
    const distance = event.changedTouches[0].clientX - touchStart;
    touchStart = null;
    if (Math.abs(distance) < 50) return;
    if (distance < 0) next();
    else previous();
  });

  deck.addEventListener("click", function () {
    if (started) next();
  });

  document.getElementById("next").addEventListener("click", next);
  document.getElementById("prev").addEventListener("click", previous);
  document.getElementById("fullscreen").addEventListener("click", toggleFullscreen);
  soundButton.addEventListener("click", () => setSound(!sound.isEnabled()));
  document.getElementById("entrySound").addEventListener("click", () => begin(true));
  document.getElementById("entryMute").addEventListener("click", () => begin(false));
  document.addEventListener("mousemove", wake);
  window.addEventListener("resize", fit);

  fit();
  index = initialIndex();
  slides[index].classList.add("is-active");
  updateChrome();
  document.getElementById("entrySound").focus();
})();
