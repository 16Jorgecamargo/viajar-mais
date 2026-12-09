Viajar.soundscape = (function () {
  const path = "journey/";
  const levels = { forest: .337, waves: .354, mountain: .358, campfire: .42, crickets: .356, grove: .362, cafe: .355 };
  const seconds = { cafe: 16 };
  const beds = new Map();
  let mix = { ambience: 1 };

  function createBed(name, engine) {
    const gain = engine.context.createGain();
    const source = engine.context.createBufferSource();
    const bed = { gain: gain, source: source, isReady: false, stopTimer: 0 };
    gain.gain.value = 0;
    gain.connect(engine.output);
    beds.set(name, bed);
    engine.load(path + name).then(function (buffer) {
      if (beds.get(name) !== bed) return;
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = .5;
      source.loopEnd = .5 + (seconds[name] || 20);
      source.connect(gain);
      source.start(0, Math.random() * 12);
      bed.isReady = true;
      apply();
    }).catch(function () {
      if (beds.get(name) === bed) beds.delete(name);
    });
  }

  function fade(gain, context, target, duration) {
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(target, now + duration);
  }

  function dispose(name, bed) {
    beds.delete(name);
    if (bed.isReady) bed.source.stop();
    bed.gain.disconnect();
  }

  function apply() {
    const engine = Viajar.sound.engine();
    if (!engine) return;
    const isOn = engine.isActive();
    Viajar.sound.setAmbienceFactor(mix.ambience || 0);
    Object.keys(levels).forEach(function (name) {
      const target = isOn ? (mix[name] || 0) : 0;
      const bed = beds.get(name);
      if (!bed) {
        if (target > 0) createBed(name, engine);
        return;
      }
      clearTimeout(bed.stopTimer);
      if (bed.isReady) fade(bed.gain.gain, engine.context, target * levels[name], target > 0 ? 1.8 : 1.4);
      if (target === 0) bed.stopTimer = setTimeout(() => dispose(name, bed), 2600);
    });
  }

  function set(next) {
    if (JSON.stringify(next) === JSON.stringify(mix)) return;
    mix = next;
    apply();
  }

  function init() {
    Viajar.sound.onEngine(apply);
  }

  return { init: init, set: set, current: () => Object.assign({}, mix), playing: () => Array.from(beds.keys()) };
})();
