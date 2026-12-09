Viajar.wind = (function () {
  const motion = Viajar.motion;
  const pendulum = motion.createSpring(30, 2.6);
  const bodies = [
    { selector: ".tag-swing", spring: pendulum, idle: .25, speed: .5, phase: 0 },
    { selector: ".sidebar-foliage", idle: .3, speed: .38, phase: 1.1, skew: true },
    { selector: ".hero-foliage-left img", idle: .4, speed: .34, phase: 1.7, skew: true },
    { selector: ".hero-foliage-right img", idle: .4, speed: .31, phase: .2, skew: true },
    { selector: ".hydrangea", idle: .5, speed: .45, phase: 2.2 },
    { selector: ".tag-foliage", idle: .25, speed: .36, phase: .4, skew: true },
    { selector: ".tag-leaf", idle: .6, speed: .42, phase: .9 },
    { selector: ".brand-tree", idle: .4, speed: .4, phase: 2.6, skew: true }
  ];
  let frameId = 0;
  let lastTime = 0;

  function swingTag(strength) {
    pendulum.velocity += strength;
  }

  function applyBodies(seconds) {
    bodies.forEach(function (body) {
      if (!body.element) return;
      const drive = body.spring ? body.spring.value : 0;
      const idle = Math.sin(seconds * body.speed * 2 + body.phase) * body.idle;
      const angle = motion.clamp(drive + idle, -9, 9);
      body.element.style.transform = body.skew ? "skewX(" + (-angle).toFixed(3) + "deg)" : "rotate(" + angle.toFixed(3) + "deg)";
    });
  }

  function tick(timestamp) {
    const delta = Math.min(.032, (timestamp - lastTime) / 1000 || .016);
    lastTime = timestamp;
    pendulum.step(delta);
    applyBodies(timestamp / 1000);
    frameId = requestAnimationFrame(tick);
  }

  function sync() {
    const shouldRun = motion.isEnabled() && !document.hidden;
    if (shouldRun && !frameId) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(tick);
    }
    if (!shouldRun && frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (!motion.isEnabled()) {
      bodies.forEach(function (body) {
        if (body.element) body.element.style.transform = "";
      });
    }
  }

  function init() {
    bodies.forEach(function (body) {
      body.element = document.querySelector(body.selector);
    });
    document.addEventListener("visibilitychange", sync);
    motion.subscribe(sync);
    sync();
  }

  return { init: init, swingTag: swingTag };
})();
