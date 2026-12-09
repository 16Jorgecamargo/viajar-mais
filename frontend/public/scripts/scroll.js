Viajar.scroll = (function () {
  const motion = Viajar.motion;
  const items = [];
  const listeners = [];
  const arrivals = [];
  const cooldowns = new Map();
  const tallQuery = window.matchMedia("(min-height: 560px)");
  const wideQuery = window.matchMedia("(min-width: 1181px)");
  const marks = [];
  const state = { y: 0, height: 1, width: 1, speed: 0, total: 1 };
  let frameId = 0;
  let lastTime = 0;
  let lastY = 0;
  let isFlat = false;

  function clamp(value) {
    return motion.clamp(value, 0, 1);
  }

  function range(value, start, end) {
    return clamp((value - start) / (end - start));
  }

  function mix(from, to, amount) {
    return from + (to - from) * amount;
  }

  function smooth(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  function measure() {
    state.width = document.documentElement.clientWidth;
    state.height = window.innerHeight;
    state.y = window.scrollY;
    state.total = Math.max(1, document.documentElement.scrollHeight - state.height);
    items.forEach(prepareHold);
    items.forEach(function (item) {
      const rect = item.element.getBoundingClientRect();
      item.top = rect.top + state.y;
      item.height = rect.height;
      item.isDirty = true;
      if (item.isHeld) item.holdStart = item.top + item.holdPadding - item.holdTop;
    });
    state.total = Math.max(1, document.documentElement.scrollHeight - state.height);
    placeBeats();
    wake();
  }

  function navHeight() {
    return document.getElementById("journeyNav").offsetHeight;
  }

  function prepareHold(item) {
    if (item.mode !== "hold") return;
    const tall = item.wrap.offsetHeight;
    const room = state.height - navHeight();
    item.isHeld = !isFlat && wideQuery.matches && tall <= room - 48;
    item.element.classList.toggle("is-held", item.isHeld);
    if (!item.isHeld) return;
    const style = getComputedStyle(item.element);
    item.holdTop = navHeight() + (room - tall) / 2;
    item.holdPadding = parseFloat(style.paddingTop);
    item.holdLength = Math.max(1, item.element.offsetHeight - item.holdPadding - parseFloat(style.paddingBottom) - tall);
    item.element.style.setProperty("--hold-top", item.holdTop.toFixed(1) + "px");
  }

  function centerOf(item) {
    const nav = navHeight();
    const room = state.height - nav;
    return item.height <= room ? item.top + item.height / 2 - nav - room / 2 : item.top - nav;
  }

  function positionOf(item, at) {
    if (typeof at === "function") return at();
    if (item.mode === "pin") return item.top + (item.height - state.height) * at;
    if (item.isHeld) return item.holdStart + item.holdLength * at;
    return centerOf(item);
  }

  function placeBeats() {
    const beats = [];
    const zones = [];
    items.forEach(function (item) {
      if (!item.beats || isFlat) return;
      const isStaged = item.mode === "pin" || item.isHeld;
      const list = typeof item.beats === "function" ? item.beats() : item.beats;
      (isStaged || item.mode !== "hold" ? list : list.slice(0, 1)).forEach(function (at, index) {
        const y = Math.round(motion.clamp(positionOf(item, at), 0, state.total));
        beats.push({ key: item.element.id + "-" + index, y: y, index: index, dwell: item.dwell, onArrive: item.onArrive, item: item, at: at });
      });
      if (item.mode === "pin") zones.push({ from: item.top, to: item.top + item.height - state.height, isPinned: true });
      if (item.isHeld) zones.push({ from: item.holdStart, to: item.holdStart + item.holdLength });
    });
    Viajar.glide.refresh(beats, zones);
    placeMarks(beats);
  }

  function placeMarks(beats) {
    marks.splice(0).forEach((mark) => mark.remove());
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    beats.filter((beat) => beat.item.mode === "pin").forEach(function (beat) {
      const mark = document.createElement("i");
      mark.className = "beat-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.style.top = (beat.y - beat.item.top).toFixed(0) + "px";
      beat.item.element.append(mark);
      marks.push(mark);
    });
  }

  function targetOf(item) {
    if (isFlat && item.mode !== "enter") return item.flatValue;
    if (item.mode === "pin") return clamp((state.y - item.top) / Math.max(1, item.height - state.height));
    if (item.isHeld) return clamp((state.y - item.holdStart) / item.holdLength);
    if (item.mode === "enter") return clamp((state.y + state.height - item.top) / (state.height * item.span));
    return clamp((state.y + state.height - item.top) / (item.height + state.height));
  }

  function refreshActivity(item) {
    const isActive = item.top < state.y + state.height && item.top + item.height > state.y;
    if (isActive === item.isActive) return;
    item.isActive = isActive;
    if (item.toggle) item.toggle(isActive);
  }

  function stepItem(item, blend) {
    refreshActivity(item);
    const target = targetOf(item);
    const difference = target - item.value;
    const isNear = item.top < state.y + state.height * 2 && item.top + item.height > state.y - state.height;
    const jump = item.isDirty || !item.smooth || !isNear || !motion.isEnabled();
    if (Math.abs(difference) < .00008 && !item.isDirty) return false;
    const previous = item.value;
    item.value = jump || Math.abs(difference) < .0002 ? target : previous + difference * blend;
    const wasDirty = item.isDirty;
    item.isDirty = false;
    item.update(item.value, wasDirty ? item.value : previous, item);
    return item.value !== target;
  }

  function frame(time) {
    frameId = 0;
    const delta = Math.min(.05, Math.max(.001, (time - lastTime) / 1000));
    lastTime = time;
    state.y = Viajar.glide.step(delta);
    const instant = (state.y - lastY) / delta;
    lastY = state.y;
    state.speed += (instant - state.speed) * Math.min(1, delta * 9);
    if (Math.abs(state.speed) < 2) state.speed = 0;
    const blend = 1 - Math.exp(-delta * 11);
    let isMoving = state.speed !== 0 || Viajar.glide.isBusy();
    items.forEach(function (item) {
      if (stepItem(item, blend)) isMoving = true;
    });
    listeners.forEach((listener) => listener(state, delta));
    if (isMoving) wake();
  }

  function wake() {
    if (frameId) return;
    if (performance.now() - lastTime > 120) {
      lastTime = performance.now() - 16;
      lastY = state.y;
    }
    frameId = requestAnimationFrame(frame);
  }

  function track(element, options) {
    const item = Object.assign({ element: element, mode: "cover", smooth: true, span: 1, dwell: 340, flatValue: options.mode === "pin" ? 1 : .5, value: 0, isActive: null, isDirty: true, top: 0, height: 1 }, options);
    items.push(item);
    return item;
  }

  function syncFlat() {
    const next = !motion.isEnabled() || !tallQuery.matches;
    isFlat = next;
    document.documentElement.classList.toggle("is-flat", next);
    requestAnimationFrame(measure);
  }

  function go(top) {
    Viajar.glide.go(top);
  }

  function goTo(element, offset) {
    const rect = element.getBoundingClientRect();
    go(rect.top + window.scrollY + (offset || 0));
  }

  function goToProgress(item, progress) {
    if (isFlat) return;
    go(item.top + (item.height - state.height) * progress);
  }

  function goToScene(element) {
    const item = items.find((candidate) => candidate.element === element && candidate.beats);
    if (!item || isFlat) {
      goTo(element, -navHeight());
      return;
    }
    const list = typeof item.beats === "function" ? item.beats() : item.beats;
    go(positionOf(item, item.scene || list[0]));
  }

  function accent(beat, isFirst) {
    arrivals.forEach((listener) => listener(beat, isFirst));
  }

  function cue(name, options, cooldown) {
    if (Viajar.glide.isTravelling() || isFlat || Math.abs(state.speed) > 12000) return;
    const now = performance.now();
    if (now - (cooldowns.get(name) || -9999) < (cooldown || 400)) return;
    cooldowns.set(name, now);
    Viajar.sound.play(name, options);
  }

  function crossed(previous, value, mark) {
    if (previous < mark && value >= mark) return 1;
    if (previous >= mark && value < mark) return -1;
    return 0;
  }

  function init() {
    Viajar.glide.init({ state: state, wake: wake, isFlat: () => isFlat, onArrive: accent });
    syncFlat();
    motion.subscribe(syncFlat);
    tallQuery.addEventListener("change", syncFlat);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if (document.fonts) document.fonts.ready.then(measure);
    new ResizeObserver(measure).observe(document.querySelector(".journey"));
    measure();
  }

  return {
    init: init,
    track: track,
    measure: measure,
    onFrame: (listener) => listeners.push(listener),
    state: state,
    isFlat: () => isFlat,
    isTravelling: () => Viajar.glide.isTravelling(),
    onArrive: (listener) => arrivals.push(listener),
    goToScene: goToScene,
    go: go,
    goTo: goTo,
    goToProgress: goToProgress,
    cue: cue,
    crossed: crossed,
    clamp: clamp,
    range: range,
    mix: mix,
    smooth: smooth
  };
})();
