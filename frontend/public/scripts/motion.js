Viajar.motion = (function () {
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const subscribers = [];
  let paused = Viajar.storage.read("motionPaused", false);

  function isEnabled() {
    return !paused && !reduceQuery.matches;
  }

  function apply() {
    document.documentElement.classList.toggle("motion-off", !isEnabled());
    subscribers.forEach((subscriber) => subscriber(isEnabled()));
  }

  function setPaused(value) {
    paused = value;
    Viajar.storage.write("motionPaused", value);
    apply();
  }

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  const ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    outBack: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
    outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 7 - .75) * 2.094) + 1)
  };

  function progress(elapsed, start, duration, easing) {
    return easing(clamp((elapsed - start) / duration, 0, 1));
  }

  function createSpring(stiffness, damping) {
    return {
      value: 0,
      velocity: 0,
      target: 0,
      step: function (delta) {
        const force = (this.target - this.value) * stiffness - this.velocity * damping;
        this.velocity += force * delta;
        this.value += this.velocity * delta;
        return this.value;
      }
    };
  }

  function play(element, keyframes, options) {
    if (!isEnabled() || !element) return null;
    return element.animate(keyframes, Object.assign({ fill: "backwards" }, options));
  }

  reduceQuery.addEventListener("change", apply);
  document.documentElement.classList.toggle("motion-off", !isEnabled());

  return {
    isEnabled: isEnabled,
    isPaused: () => paused,
    setPaused: setPaused,
    subscribe: (subscriber) => subscribers.push(subscriber),
    clamp: clamp,
    ease: ease,
    progress: progress,
    createSpring: createSpring,
    play: play
  };
})();
