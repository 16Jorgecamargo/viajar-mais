Viajar.journeyBird = (function () {
  const scroll = Viajar.scroll;
  const motion = Viajar.motion;
  const place = { x: -20, y: 40 };
  const bodyAxis = 20;
  const bank = motion.createSpring(30, 7);
  let element;
  let wingUp;
  let wingDown;
  let seed;
  let landing = 0;
  let shown = 1;
  let keys = [];
  let frameId = 0;
  let lastTime = 0;
  let phase = 0;
  let energy = 0;
  let facing = 1;
  let heading = 1;
  let seenSection = null;
  let isFlying = false;

  const route = [
    { id: "heroStage", at: 0, x: 21, y: 51, size: .76 },
    { id: "heroStage", at: .3, x: 46, y: 58, size: .9 },
    { id: "featured", at: .4, x: 62, y: 47, size: .8 },
    { id: "featured", at: .5, x: 62, y: 33, size: .8 },
    { id: "featured", at: .62, x: 66, y: 15, size: .8 },
    { id: "benefits", at: .18, x: 30, y: 46, size: .9 },
    { id: "benefits", at: .5, x: 12, y: 14, size: 1 },
    { id: "benefits", at: .92, x: 84, y: 22, size: 1 },
    { id: "explore-map", at: .05, x: 90, y: 16, size: .9 },
    { id: "explore-map", at: .22, x: 62, y: 14, size: .8 },
    { id: "explore-map", at: .42, x: 92, y: 40, size: .85 },
    { id: "explore-map", at: .62, x: 44, y: 86, size: .8 },
    { id: "explore-map", at: .82, x: 92, y: 16, size: .9 },
    { id: "explore-map", at: .97, x: 56, y: 14, size: .9 },
    { id: "seasons", at: .12, x: 56, y: 20, size: 1 },
    { id: "seasons", at: .5, x: 92, y: 14, size: .8 },
    { id: "seasons", at: .85, x: 56, y: 24, size: .9 },
    { id: "stays", at: .06, x: 54, y: 22, size: .9 },
    { id: "stays", at: .3, x: 49, y: 33, size: .8 },
    { id: "stays", at: .62, x: 55, y: 27, size: .85 },
    { id: "stays", at: .95, x: 48, y: 20, size: .9 },
    { id: "serra", at: .08, x: 52, y: 45, size: 1 },
    { id: "serra", at: .34, x: 88, y: 64, size: .85 },
    { id: "serra", at: .62, x: 10, y: 66, size: .9 },
    { id: "serra", at: .9, x: 88, y: 62, size: 1 },
    { id: "planner", at: .2, x: 92, y: 18, size: 1 },
    { id: "planner", at: .6, x: 44, y: 18, size: .8 },
    { id: "planner", at: .95, x: 60, y: 88, size: .8 },
    { id: "booking", at: .12, x: 88, y: 18, size: .9 },
    { id: "booking", at: .5, x: 64, y: 11, size: .8 },
    { id: "booking", at: .85, x: 90, y: 14, size: .9 },
    { id: "postcard", at: .3, x: 92, y: 20, size: .9 },
    { id: "postcard", at: .7, x: 44, y: 20, size: .8 },
    { id: "loyalty", at: .06, x: 60, y: 22, size: 1 },
    { id: "loyalty", at: .15, x: 48, y: 30, size: 1 },
    { id: "loyalty", at: .3, x: 66, y: 28, size: 1 },
    { id: "loyalty", at: .5, x: 86, y: 26, size: 1 },
    { id: "loyalty", at: .72, x: 60, y: 18, size: .9 },
    { id: "suggestions", at: .3, x: 60, y: 16, size: .9 },
    { id: "suggestions", at: .46, x: 106, y: 12, size: .8 },
    { id: "suggestions", at: .85, x: 106, y: 60, size: .8 },
    { id: "partner", at: .3, x: 88, y: 40, size: .9 },
    { id: "partner", at: .5, x: 56, y: 20, size: 1 },
    { id: "partner", at: .72, x: 90, y: 26, size: 1 },
    { id: "questions", at: .5, x: 92, y: 61, size: .74 }
  ];

  const narrowRoute = [
    { id: "heroStage", at: 0, x: 80, y: 61, size: .58 },
    { id: "heroStage", at: .4, x: 30, y: 52, size: .66 },
    { id: "featured", at: .16, x: 82, y: 91, size: .6 },
    { id: "featured", at: .5, x: 82, y: 91, size: .6 },
    { id: "benefits", at: .5, x: 84, y: 15, size: .66 },
    { id: "explore-map", at: .06, x: 84, y: 58, size: .6 },
    { id: "explore-map", at: .3, x: 16, y: 38, size: .6 },
    { id: "explore-map", at: .6, x: 84, y: 40, size: .6 },
    { id: "explore-map", at: .9, x: 86, y: 58, size: .6 },
    { id: "seasons", at: .12, x: 16, y: 82, size: .7 },
    { id: "seasons", at: .5, x: 82, y: 90, size: .6 },
    { id: "seasons", at: .9, x: 16, y: 82, size: .7 },
    { id: "stays", at: .08, x: 86, y: 42, size: .6 },
    { id: "stays", at: .5, x: 12, y: 44, size: .6 },
    { id: "stays", at: .92, x: 86, y: 42, size: .6 },
    { id: "serra", at: .08, x: 78, y: 46, size: .7 },
    { id: "serra", at: .4, x: 14, y: 58, size: .6 },
    { id: "serra", at: .7, x: 82, y: 58, size: .6 },
    { id: "serra", at: .95, x: 78, y: 64, size: .7 },
    { id: "planner", at: .25, x: 84, y: 60, size: .66 },
    { id: "planner", at: .6, x: 14, y: 63, size: .6 },
    { id: "planner", at: .95, x: 13, y: 64, size: .6 },
    { id: "booking", at: .02, x: 80, y: 14, size: .6 },
    { id: "booking", at: .16, x: 116, y: 20, size: .6 },
    { id: "booking", at: .9, x: 116, y: 24, size: .6 },
    { id: "postcard", at: .2, x: 84, y: 30, size: .6 },
    { id: "postcard", at: .42, x: 116, y: 22, size: .6 },
    { id: "loyalty", at: .06, x: 80, y: 60, size: .66 },
    { id: "loyalty", at: .16, x: 18, y: 59, size: .66 },
    { id: "loyalty", at: .32, x: 50, y: 58, size: .66 },
    { id: "loyalty", at: .52, x: 82, y: 58, size: .66 },
    { id: "loyalty", at: .9, x: 50, y: 58, size: .6 },
    { id: "suggestions", at: .12, x: 116, y: 20, size: .6 },
    { id: "suggestions", at: .26, x: 84, y: 18, size: .6 },
    { id: "suggestions", at: .42, x: 116, y: 14, size: .6 },
    { id: "partner", at: .5, x: 116, y: 40, size: .6 },
    { id: "partner", at: .76, x: 84, y: 28, size: .66 },
    { id: "questions", at: .28, x: 84, y: 15, size: .6 },
    { id: "questions", at: .4, x: 116, y: 20, size: .6 }
  ];

  function buildKeys() {
    const state = scroll.state;
    keys = (state.width <= 1180 ? narrowRoute : route).map(function (point) {
      if (point.id === "heroStage") return { page: state.height * point.at, x: point.x, y: point.y, size: point.size };
      const rect = document.getElementById(point.id).getBoundingClientRect();
      const top = rect.top + state.y;
      const isPin = rect.height > state.height * 1.5;
      const span = isPin ? rect.height - state.height : rect.height + state.height;
      const start = isPin ? top : top - state.height;
      return { page: start + span * point.at, x: point.x, y: point.y, size: point.size };
    });
    const perch = Viajar.journeyFarewell.perch();
    landing = Viajar.journeyFarewell.landing();
    const dropX = perch.x / state.width * 100;
    const dropY = Math.max(8, (perch.top - landing) / state.height * 100);
    keys = keys.filter((key) => key.page < landing - state.height * .42);
    keys.push({ page: landing - state.height * .42, x: dropX, y: 30, size: .9 });
    keys.push({ page: landing, x: dropX, y: dropY, size: .62 });
    keys.sort((a, b) => a.page - b.page);
  }

  function goal() {
    const y = scroll.state.y;
    if (y <= keys[0].page) return keys[0];
    for (let index = 0; index < keys.length - 1; index += 1) {
      const from = keys[index];
      const to = keys[index + 1];
      if (y < to.page) {
        const t = scroll.smooth((y - from.page) / Math.max(1, to.page - from.page));
        return { x: scroll.mix(from.x, to.x, t), y: scroll.mix(from.y, to.y, t) - Math.sin(t * Math.PI) * 5, size: scroll.mix(from.size, to.size, t) };
      }
    }
    return keys[keys.length - 1];
  }

  function pose(wing, isShown, transform) {
    wing.style.opacity = isShown ? "1" : "0";
    if (isShown) wing.style.transform = transform;
  }

  function flapWing(lift, stroke) {
    const isRaised = lift >= 0;
    const span = Math.max(.05, Math.min(1.04, Math.abs(lift) * (1 - Math.max(0, stroke) * .12)));
    const sweep = stroke * (isRaised ? 7 : -7);
    const depth = 1 + (1 - Math.min(1, Math.abs(lift))) * .07;
    const transform = `rotate(${-bodyAxis}deg) scale(${depth.toFixed(3)}, ${span.toFixed(3)}) skewX(${sweep.toFixed(2)}deg) rotate(${bodyAxis}deg)`;
    const isEdge = Math.abs(lift) < .06;
    pose(wingUp, isRaised && !isEdge, transform);
    pose(wingDown, !isRaised && !isEdge, transform);
  }

  function frame(time) {
    frameId = 0;
    const delta = Math.min(.04, Math.max(.001, (time - lastTime) / 1000));
    lastTime = time;
    const target = goal();
    const seconds = time / 1000;
    const pull = 1 - Math.exp(-delta * 2.6);
    const aimY = target.y + Math.sin(seconds * 1.1) * 1.4;
    const moveX = (target.x - place.x) * pull;
    const moveY = (aimY - place.y) * pull;
    place.x += moveX;
    place.y += moveY;
    const speed = Math.hypot(moveX * scroll.state.width / 100, moveY * scroll.state.height / 100) / delta;
    energy += (Math.min(1, speed / 620) - energy) * Math.min(1, delta * 4);
    if (Math.abs(moveX) / delta > 5) heading = Math.sign(moveX);
    facing += (heading - facing) * Math.min(1, delta * 13);
    const turn = Math.sign(facing || heading) * Math.max(.42, Math.abs(facing));
    bank.target = Math.max(-28, Math.min(28, moveY / delta * .9));
    const tilt = bank.step(delta);
    const effort = scroll.smooth(scroll.range(energy, .08, .5));
    const gliding = effort < .2 ? Math.max(0, Math.sin(seconds * .7)) : 0;
    phase += delta * (3.4 + effort * 7.6) * (1 - gliding * .5);
    const flap = Math.sin(phase);
    const reach = scroll.mix(.3, .9, effort);
    flapWing(scroll.mix(.56, .1, effort) + flap * reach, Math.cos(phase));
    const x = place.x / 100 * scroll.state.width;
    const y = place.y / 100 * scroll.state.height + Math.sin(phase - .5) * 7 * reach;
    const size = target.size;
    element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${((tilt + Math.cos(phase) * 1.6 * reach) * turn).toFixed(2)}deg) scale(${(turn * size).toFixed(3)}, ${size.toFixed(3)})`;
    shown += ((Viajar.journeyFarewell.isPerched() ? 0 : 1) - shown) * Math.min(1, delta * 14);
    element.style.opacity = shown.toFixed(3);
    seed.style.opacity = scroll.state.y > landing - scroll.state.height * .62 ? "0" : "1";
    request();
  }

  function request() {
    if (frameId || !isFlying || document.hidden || !motion.isEnabled() || !keys.length) return;
    frameId = requestAnimationFrame(frame);
  }

  function takeOff() {
    isFlying = true;
    lastTime = performance.now();
    request();
    if (motion.isEnabled()) Viajar.sound.play("journey/wings", { delay: .9, pan: -.4, gain: .8 });
  }

  function announce() {
    const middle = scroll.state.y + scroll.state.height / 2;
    const section = Array.from(document.querySelectorAll(".journey-section")).find(function (candidate) {
      const rect = candidate.getBoundingClientRect();
      return rect.top + scroll.state.y <= middle && rect.bottom + scroll.state.y > middle;
    });
    const id = section ? section.id : null;
    if (id === seenSection) return;
    seenSection = id;
    if (id && Math.abs(scroll.state.speed) > 10) scroll.cue("journey/wings", { pan: place.x / 50 - 1, gain: .8 }, 2600);
  }

  function init() {
    element = document.getElementById("journeyBird");
    wingUp = element.querySelector(".bird-wing-up");
    wingDown = element.querySelector(".bird-wing-down");
    seed = element.querySelector(".bird-seed");
    seed.style.transition = "opacity .25s ease";
    buildKeys();
    window.addEventListener("load", buildKeys);
    window.addEventListener("resize", buildKeys);
    new ResizeObserver(buildKeys).observe(document.getElementById("journey"));
    scroll.onFrame(function () {
      announce();
      request();
    });
    motion.subscribe(function (isOn) {
      if (!isOn) element.style.opacity = "0";
      request();
    });
    document.addEventListener("visibilitychange", request);
  }

  return { init: init, takeOff: takeOff };
})();
