Viajar.sound = (function () {
  const path = "assets/sounds/";
  const levels = {
    "tap": .48, "tab": .5, "flick": .54, "open": .52, "close": .44, "favorite": .52, "search": .64, "error": .5, "notice": .48,
    "empty": .5, "stamp": .9, "buckle": .8, "seed": .55, "rip": .44, "plus": .62, "minus": .62, "lamp": .46, "drawer-open": .4,
    "drawer-close": .46, "waterfalls": .56, "culture": .36, "food": .58, "adventure": .5, "tours": .46, "robin-1": .46, "robin-2": .46, "robin-3": .46,
    "journey/chuff-1": .35, "journey/chuff-2": .37, "journey/chuff-3": .38, "journey/chuff-4": .31, "journey/tick": .39, "journey/horn": .23,
    "journey/wings": .3, "journey/pencil": .33, "journey/pin": .38, "journey/page": .47, "journey/sheet": .4, "journey/gust": .3, "journey/shutter": .42,
    "journey/drop": .44, "journey/owl": .28, "journey/leaves": .25, "journey/frost": .25, "journey/cup": .41, "journey/plop": .39, "journey/grow": 1
  };
  const categorySounds = { waterfalls: ["waterfalls"], nature: ["robin-1", "robin-2", "robin-3"], culture: ["culture"], food: ["food"], adventure: ["adventure"], tours: ["tours"] };
  const ambienceName = "ambience";
  const loopStart = .5;
  const loopSeconds = 24;
  const ambienceLevel = .25;
  const outputGain = 2.4;
  const openFrequency = 18000;
  const muffledFrequency = 620;
  const settings = {
    effects: Viajar.storage.read("soundEffects", true),
    ambience: Viajar.storage.read("soundAmbience", true),
    volume: Math.min(100, Math.max(0, Number(Viajar.storage.read("soundVolume", 70)) || 0))
  };
  const buffers = new Map();
  const subscribers = [];
  let context = null;
  let master = null;
  let ambienceGain = null;
  let ambienceFilter = null;
  let bedFilter = null;
  let bedGain = null;
  let ambienceSource = null;
  let birdTimer = 0;
  let categoryVoice = null;
  let lastPlayed = -1000;
  let isHeld = false;
  let ambienceFactor = 1;
  const engineListeners = [];

  function extension() {
    if (Viajar.assets.isLocalFile) return ".mp3";
    const probe = document.createElement("audio");
    return probe.canPlayType('audio/ogg; codecs="opus"') ? ".ogg" : ".mp3";
  }

  const suffix = extension();

  function fetchBuffer(name, format) {
    return Viajar.assets.url(path + name + format)
      .then((source) => fetch(source))
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject(new Error(name)))
      .then((data) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(data));
  }

  function load(name) {
    if (!buffers.has(name)) {
      const preferred = window.OfflineAudioContext ? fetchBuffer(name, suffix) : Promise.reject(new Error("unsupported"));
      const pending = suffix === ".mp3" ? preferred : preferred.catch(() => fetchBuffer(name, ".mp3"));
      buffers.set(name, pending);
      pending.catch(() => buffers.delete(name));
    }
    return buffers.get(name);
  }

  function preload() {
    if (!settings.effects) return;
    Object.keys(levels).reduce((chain, name) => chain.then(() => load(name)).catch(() => undefined), Promise.resolve());
  }

  function prepare(names) {
    return Promise.allSettled(names.map(load));
  }

  function volume() {
    return outputGain * Math.pow(settings.volume / 100, 1.6);
  }

  function unlock() {
    if (isHeld || !window.AudioContext) return;
    if (!settings.effects && !settings.ambience) return;
    if (!context) {
      context = new AudioContext({ latencyHint: "interactive" });
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 8;
      limiter.attack.value = .003;
      limiter.release.value = .12;
      master = context.createGain();
      master.gain.value = volume();
      master.connect(limiter).connect(context.destination);
      ambienceFilter = context.createBiquadFilter();
      ambienceFilter.type = "lowpass";
      ambienceFilter.frequency.value = openFrequency;
      ambienceFilter.Q.value = .3;
      ambienceGain = context.createGain();
      ambienceGain.gain.value = 0;
      bedGain = context.createGain();
      bedGain.gain.value = 1;
      ambienceFilter.connect(ambienceGain).connect(bedGain);
      bedFilter = context.createBiquadFilter();
      bedFilter.type = "lowpass";
      bedFilter.frequency.value = openFrequency;
      bedFilter.Q.value = .3;
      bedFilter.connect(bedGain);
      bedGain.connect(master);
    }
    wake();
    syncAmbience();
  }

  function wake() {
    if (context && context.state !== "running" && context.state !== "closed") context.resume().catch(() => undefined);
  }

  function replaceCategoryVoice(voice) {
    if (categoryVoice) {
      categoryVoice.gain.gain.setTargetAtTime(0, context.currentTime, .04);
      categoryVoice.source.stop(context.currentTime + .3);
    }
    categoryVoice = voice;
    voice.source.addEventListener("ended", function () {
      if (categoryVoice === voice) categoryVoice = null;
    });
  }

  function playBuffer(buffer, options, level) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = (options.rate || 1) * (1 + (Math.random() - .5) * .05);
    gain.gain.value = level * (options.gain || 1);
    panner.pan.value = options.pan || 0;
    source.connect(gain).connect(panner).connect(options.output || master);
    source.start(context.currentTime + (options.delay || 0));
    if (options.isCategory) replaceCategoryVoice({ source: source, gain: gain });
  }

  function play(name, options) {
    if (!settings.effects) return;
    const details = options || {};
    lastPlayed = performance.now();
    if (!context) return;
    const requested = performance.now();
    load(name).then(function (buffer) {
      if (performance.now() - requested < 350) playBuffer(buffer, details, levels[name]);
    }).catch(() => undefined);
  }

  function playCategory(id) {
    const choices = categorySounds[id];
    play(choices[Math.floor(Math.random() * choices.length)], { isCategory: true });
  }

  function playedWithin(milliseconds) {
    return performance.now() - lastPlayed < milliseconds;
  }

  function panFor(element) {
    const rect = element.getBoundingClientRect();
    return ((rect.left + rect.width / 2) / window.innerWidth * 2 - 1) * .45;
  }

  function fade(parameter, target, seconds) {
    const now = context.currentTime;
    parameter.cancelScheduledValues(now);
    parameter.setValueAtTime(parameter.value, now);
    parameter.linearRampToValueAtTime(target, now + seconds);
  }

  function setAmbienceFactor(factor) {
    if (factor === ambienceFactor) return;
    ambienceFactor = factor;
    if (context && ambienceSource) fade(ambienceGain.gain, ambienceLevel * factor, 1.8);
  }

  function scheduleBird() {
    clearTimeout(birdTimer);
    if (!settings.ambience || document.hidden) return;
    birdTimer = setTimeout(function () {
      if (ambienceFactor < .2) {
        scheduleBird();
        return;
      }
      const name = categorySounds.nature[Math.floor(Math.random() * categorySounds.nature.length)];
      const details = { gain: .4, pan: Math.random() * 1.4 - .7, rate: .92 + Math.random() * .14, output: ambienceFilter };
      load(name).then((buffer) => playBuffer(buffer, details, levels[name])).catch(() => undefined);
      scheduleBird();
    }, 5000 + Math.random() * 11000);
  }

  function startAmbience() {
    if (ambienceSource) return;
    ambienceSource = context.createBufferSource();
    const source = ambienceSource;
    load(ambienceName).then(function (buffer) {
      if (ambienceSource !== source) return;
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopStart + loopSeconds;
      source.connect(ambienceFilter);
      source.start();
      fade(ambienceGain.gain, ambienceLevel * ambienceFactor, 2.4);
      scheduleBird();
    }).catch(function () {
      ambienceSource = null;
    });
  }

  function stopAmbience() {
    clearTimeout(birdTimer);
    if (!ambienceSource) return;
    const source = ambienceSource;
    ambienceSource = null;
    fade(ambienceGain.gain, 0, .5);
    setTimeout(function () {
      if (source.buffer) source.stop();
    }, 600);
  }

  function hold(active) {
    isHeld = active;
    if (!active) unlock();
  }

  function syncAmbience() {
    const active = settings.ambience && !document.hidden && !isHeld;
    if (!context) return;
    if (active) startAmbience();
    else stopAmbience();
    engineListeners.forEach((listener) => listener());
  }

  function engine() {
    if (!context) return null;
    return {
      context: context,
      output: bedFilter,
      load: load,
      isActive: () => settings.ambience && !document.hidden && !isHeld
    };
  }

  function muffle(active) {
    if (!context || !ambienceFilter) return;
    const now = context.currentTime;
    [ambienceFilter, bedFilter].forEach(function (filter) {
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setValueAtTime(filter.frequency.value, now);
      filter.frequency.exponentialRampToValueAtTime(active ? muffledFrequency : openFrequency, now + .45);
    });
  }

  function update(name, value) {
    settings[name] = value;
    Viajar.storage.write("sound" + name[0].toUpperCase() + name.slice(1), value);
    if (name === "volume" && master) master.gain.setTargetAtTime(volume(), context.currentTime, .03);
    if (name === "effects" && value) preload();
    unlock();
    syncAmbience();
    subscribers.forEach((subscriber) => subscriber(settings));
  }

  function watchDialogs() {
    const dialogs = Array.from(document.querySelectorAll("dialog"));
    const observer = new MutationObserver(() => muffle(dialogs.some((dialog) => dialog.open)));
    dialogs.forEach(function (dialog) {
      observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
      dialog.addEventListener("close", function () {
        if (!playedWithin(260) && !dialogs.some((other) => other.open)) play("close");
      });
    });
  }

  function tapUnclaimed(event) {
    if (playedWithin(60)) return;
    const control = event.target.closest("button, a[href], .check-option");
    if (!control || control.disabled || control.type === "submit" || control.closest("[data-close-dialog]")) return;
    play("tap", { pan: panFor(control) });
  }

  function watchVisibility() {
    document.addEventListener("visibilitychange", function () {
      syncAmbience();
      if (!document.hidden) wake();
    });
  }

  function init() {
    ["pointerdown", "touchend", "click", "keydown"].forEach((type) => document.addEventListener(type, unlock, { capture: true, passive: true }));
    document.addEventListener("click", tapUnclaimed);
    watchDialogs();
    watchVisibility();
    if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 5000 });
    else setTimeout(preload, 2500);
  }

  return {
    init: init,
    play: play,
    playCategory: playCategory,
    panFor: panFor,
    playedWithin: playedWithin,
    settings: () => Object.assign({}, settings),
    update: update,
    prepare: prepare,
    hold: hold,
    engine: engine,
    onEngine: (listener) => engineListeners.push(listener),
    setAmbienceFactor: setAmbienceFactor,
    subscribe: (subscriber) => subscribers.push(subscriber)
  };
})();
