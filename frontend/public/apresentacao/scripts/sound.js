window.Deck = window.Deck || {};

Deck.sound = (function () {
  const base = "../assets/sounds/";
  const levels = {
    "seed": .55, "tap": .48, "stamp": .8, "buckle": .75, "flick": .5, "tab": .5, "open": .5, "close": .44,
    "journey/sheet": .42, "journey/pencil": .36, "journey/pin": .4, "journey/plop": .4, "journey/page": .47,
    "journey/chuff-1": .35, "journey/chuff-2": .37, "journey/chuff-3": .38, "journey/chuff-4": .31, "journey/horn": .28,
    "journey/grow": .8, "journey/frost": .3, "journey/gust": .3, "journey/wings": .34, "journey/tick": .3, "journey/drop": .4
  };
  const beds = {
    forest: "journey/forest", grove: "journey/grove", mountain: "journey/mountain", cafe: "journey/cafe",
    campfire: "journey/campfire", crickets: "journey/crickets", waves: "journey/waves"
  };
  const bedLevel = .2;
  const ambienceLevel = .14;
  const buffers = new Map();
  let context = null;
  let master = null;
  let enabled = false;
  let currentBed = null;
  let ambience = null;

  const suffix = (function () {
    if (location.protocol === "file:") return ".mp3";
    const probe = document.createElement("audio");
    return probe.canPlayType('audio/ogg; codecs="opus"') ? ".ogg" : ".mp3";
  })();

  function decode(name, format) {
    return fetch(base + name + format)
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject(new Error(name)))
      .then((data) => context.decodeAudioData(data));
  }

  function load(name) {
    if (!context) return Promise.reject(new Error("off"));
    if (!buffers.has(name)) {
      const pending = decode(name, suffix).catch(() => decode(name, ".mp3"));
      buffers.set(name, pending);
      pending.catch(() => buffers.delete(name));
    }
    return buffers.get(name);
  }

  function start() {
    if (!window.AudioContext) return Promise.resolve(false);
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 1.6;
    master.connect(context.destination);
    enabled = true;
    Object.keys(levels).forEach((name) => load(name).catch(() => undefined));
    return context.resume().then(() => true);
  }

  function play(name, options) {
    if (!enabled || !context) return;
    const settings = options || {};
    load(name).then(function (buffer) {
      if (!enabled) return;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = settings.rate || 1;
      gain.gain.value = (levels[name] || .45) * (settings.gain || 1);
      source.connect(gain).connect(master);
      source.start(context.currentTime + (settings.delay || 0));
    }).catch(() => undefined);
  }

  function loop(name, level) {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    const voice = { gain: gain, source: null };
    load(name).then(function (buffer) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start();
      voice.source = source;
      gain.gain.setTargetAtTime(level, context.currentTime, .9);
    }).catch(() => undefined);
    return voice;
  }

  function fadeOut(voice) {
    if (!voice) return;
    voice.gain.gain.setTargetAtTime(0, context.currentTime, .6);
    setTimeout(function () {
      if (voice.source) voice.source.stop();
      voice.gain.disconnect();
    }, 3500);
  }

  function bed(key) {
    if (!enabled || !context) return;
    if (!ambience) ambience = loop("ambience", ambienceLevel);
    const name = beds[key];
    if (currentBed && currentBed.name === name) return;
    if (currentBed) fadeOut(currentBed.voice);
    currentBed = name ? { name: name, voice: loop(name, bedLevel) } : null;
  }

  function setEnabled(value) {
    if (!context) {
      if (value) return start().then(() => value);
      return Promise.resolve(false);
    }
    enabled = value;
    master.gain.setTargetAtTime(value ? 1.6 : 0, context.currentTime, .15);
    return Promise.resolve(value);
  }

  return { start: start, play: play, bed: bed, setEnabled: setEnabled, isEnabled: () => enabled };
})();
