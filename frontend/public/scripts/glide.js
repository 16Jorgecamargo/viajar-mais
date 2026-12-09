Viajar.glide = (function () {
  const motion = Viajar.motion;
  const coarseQuery = window.matchMedia("(pointer: coarse)");
  const response = 14;
  const follow = 4;
  const drift = 1.7;
  const reach = .6;
  const halo = .17;
  const restDelay = 340;
  const coastDelay = 140;
  let host = null;
  let beats = [];
  let zones = [];
  let current = 0;
  let target = 0;
  let written = 0;
  let velocity = 0;
  let direction = 1;
  let isDriving = false;
  let travel = null;
  let magnet = null;
  let lastInput = 0;
  let lastFresh = 0;
  let lastWheel = 0;
  let lastSize = 0;
  let lastSign = 0;
  let touchStart = 0;

  function isLocked() {
    return document.documentElement.classList.contains("entry-pending") || Boolean(document.querySelector("dialog[open]"));
  }

  function isEnabled() {
    return Boolean(host) && motion.isEnabled() && !host.isFlat() && !isLocked();
  }

  function limit(value) {
    return motion.clamp(value, 0, host.state.total);
  }

  function zoneAt(position) {
    return zones.find((zone) => position >= zone.from - 2 && position <= zone.to + 2) || null;
  }

  function closeness(position, beat) {
    const distance = (position - beat.y) / (host.state.height * halo);
    return Math.exp(-distance * distance);
  }

  function resistance(position) {
    return beats.reduce((most, beat) => Math.max(most, beat.weight * closeness(position, beat)), 0);
  }

  function pace(position) {
    const free = zoneAt(position) ? 1.7 : 2.2;
    return host.state.height * (free + (.4 - free) * resistance(position));
  }

  function halt() {
    isDriving = false;
    travel = null;
    magnet = null;
    velocity = 0;
    current = window.scrollY;
    target = current;
  }

  function start() {
    if (isDriving) return;
    current = window.scrollY;
    target = current;
    written = current;
    velocity = 0;
    isDriving = true;
    host.wake();
  }

  function push(delta, isFresh) {
    const now = performance.now();
    if (travel) {
      if (!isFresh) return;
      travel = null;
      target = current;
    }
    if (!isFresh && Math.abs(delta) < 4 && !isDriving) return;
    start();
    magnet = null;
    direction = delta > 0 ? 1 : -1;
    lastInput = now;
    if (isFresh) lastFresh = now;
    const hold = resistance(current);
    const gain = isFresh ? 1 - .15 * hold : 1 - .6 * hold;
    const base = Math.sign(target - current) === -direction ? current : target;
    const lead = host.state.height * reach;
    target = limit(motion.clamp(base + delta * gain, current - lead, current + lead));
  }

  function rest(now) {
    if (magnet || travel || now - lastInput < restDelay || Math.abs(velocity) > host.state.height * .05) return;
    lastInput = Infinity;
    const height = host.state.height;
    const before = beats.filter((beat) => beat.y <= current + 1).pop();
    const after = beats.find((beat) => beat.y > current + 1);
    const zone = zoneAt(current);
    const spacing = before && after ? after.y - before.y : height;
    const near = [before, after].filter(Boolean).map(function (beat) {
      const isBehind = (beat.y - current) * direction < 0;
      return { beat: beat, distance: Math.abs(beat.y - current), radius: zone ? Math.min(height * .34, spacing * .48) * (isBehind ? .5 : 1) : height * (isBehind ? .03 : .12) };
    }).filter((option) => option.distance < option.radius).sort((a, b) => a.distance - b.distance)[0];
    if (!near || near.distance < 3) return;
    magnet = { start: now };
    target = limit(near.beat.y);
  }

  function visit(previous, delta) {
    if (travel && !travel.isLeap) return;
    const height = host.state.height;
    beats.forEach(function (beat) {
      const distance = Math.abs(beat.y - current);
      const isCrossed = previous < beat.y !== current < beat.y;
      if (!beat.isInside && (distance < 34 || isCrossed)) {
        beat.isInside = true;
        beat.visits += 1;
        if (beat.onArrive) beat.onArrive(beat.index, beat.visits === 1);
        host.onArrive(beat, beat.visits === 1);
      }
      if (beat.isInside && distance > height * .3) beat.isInside = false;
      if (distance < height * .14) beat.seen += delta * 1000;
      const isDone = beat.seen > beat.dwell || current > beat.y + height * .2;
      const rest = isDone ? 0 : 1;
      const rate = isDone ? 2.2 : .4;
      beat.weight += (rest - beat.weight) * (1 - Math.exp(-delta * rate));
    });
  }

  function travelStep(now) {
    const amount = motion.clamp((now - travel.start) / travel.duration, 0, 1);
    const eased = amount < .5 ? 4 * amount * amount * amount : 1 - Math.pow(-2 * amount + 2, 3) / 2;
    current = travel.from + (travel.to - travel.from) * eased;
    if (amount < 1) return;
    current = travel.to;
    target = current;
    velocity = 0;
    travel = null;
  }

  function coast(now, delta) {
    if (magnet || now - lastFresh < coastDelay) return;
    target += (current - target) * (1 - Math.exp(-delta * 3 * resistance(current)));
  }

  function followStep(now, delta) {
    const cap = pace(current);
    const strength = magnet ? drift * motion.clamp((now - magnet.start) / 420, 0, 1) : follow;
    const wanted = cap * Math.tanh((target - current) * strength / cap);
    velocity += (wanted - velocity) * (1 - Math.exp(-delta * response));
    current = limit(current + velocity * delta);
    if (Math.abs(target - current) > .4 || Math.abs(velocity) > 5) return;
    current = target;
    velocity = 0;
    if (lastInput === Infinity) {
      isDriving = false;
      magnet = null;
    }
  }

  function step(delta) {
    const actual = window.scrollY;
    if (!isDriving) {
      const past = current;
      current = actual;
      target = actual;
      visit(past, delta);
      return actual;
    }
    if (Math.abs(actual - written) > 4) {
      halt();
      return actual;
    }
    const now = performance.now();
    const previous = current;
    if (travel) {
      travelStep(now);
    } else {
      rest(now);
      coast(now, delta);
      followStep(now, delta);
    }
    visit(previous, delta);
    window.scrollTo({ top: current, behavior: "instant" });
    written = window.scrollY;
    return Math.abs(written - current) > 2 ? written : current;
  }

  function canScroll(element, delta) {
    for (let node = element; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      if (node.scrollHeight <= node.clientHeight + 1) continue;
      const overflow = getComputedStyle(node).overflowY;
      if (overflow !== "auto" && overflow !== "scroll") continue;
      if (delta > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 1) return true;
    }
    return false;
  }

  function isFreshWheel(delta, now) {
    const size = Math.abs(delta);
    const gap = now - lastWheel;
    const isFresh = gap > 130 || Math.sign(delta) !== lastSign || size > lastSize * 1.2 + 2 || size >= 90 && Math.abs(size - lastSize) < 1;
    lastWheel = now;
    lastSize = size;
    lastSign = Math.sign(delta);
    return isFresh;
  }

  function wheel(event) {
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (isLocked()) {
      if (!canScroll(event.target, event.deltaY)) event.preventDefault();
      return;
    }
    if (!isEnabled()) return;
    const unit = event.deltaMode === 1 ? 36 : event.deltaMode === 2 ? host.state.height * .8 : 1;
    const delta = event.deltaY * unit;
    if (canScroll(event.target, delta)) return;
    event.preventDefault();
    push(delta, isFreshWheel(delta, performance.now()));
  }

  function leap(way) {
    const height = host.state.height;
    const from = travel ? travel.to : current;
    const ahead = way > 0 ? beats.find((beat) => beat.y > from + 8) : beats.filter((beat) => beat.y < from - 8).pop();
    const goal = ahead && Math.abs(ahead.y - from) < height * 1.3 ? ahead.y : from + way * height * .85;
    go(goal, true);
  }

  function key(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !isEnabled()) return;
    const field = event.target.closest("input, textarea, select, [contenteditable], [role='listbox'], [role='tablist'], [role='menu']");
    if (field) return;
    const isSpace = event.key === " ";
    if (isSpace && event.target.closest("button, a, summary, label")) return;
    const arrows = { ArrowDown: 1, ArrowUp: -1 };
    if (arrows[event.key]) {
      if (canScroll(event.target, arrows[event.key])) return;
      event.preventDefault();
      push(arrows[event.key] * 110, true);
      return;
    }
    const leaps = { PageDown: 1, PageUp: -1 };
    const way = isSpace ? (event.shiftKey ? -1 : 1) : leaps[event.key];
    if (way) {
      event.preventDefault();
      leap(way);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      go(event.key === "Home" ? 0 : host.state.total);
    }
  }

  function go(top, isLeap) {
    const goal = limit(top);
    if (!motion.isEnabled() || coarseQuery.matches || isLocked()) {
      halt();
      window.scrollTo({ top: goal, behavior: motion.isEnabled() ? "smooth" : "auto" });
      return;
    }
    start();
    magnet = null;
    velocity = 0;
    lastInput = Infinity;
    const distance = Math.abs(goal - current) / host.state.height;
    direction = goal < current ? -1 : 1;
    travel = { from: current, to: goal, start: performance.now(), duration: isLeap ? 820 : motion.clamp(720 + distance * 95, 800, 2300), isLeap: Boolean(isLeap) };
    host.wake();
  }

  function touchDown(event) {
    halt();
    touchStart = event.touches[0].clientY;
  }

  function touchMove(event) {
    const moved = touchStart - event.touches[0].clientY;
    if (Math.abs(moved) < 4 || !host) return;
    const y = window.scrollY;
    const isDown = moved > 0;
    const isStaged = !host.isFlat() && zones.some(function (zone) {
      if (!zone.isPinned) return false;
      const stops = beats.filter((beat) => beat.y >= zone.from - 2 && beat.y <= zone.to + 2);
      if (stops.length < 2) return false;
      const first = stops[0].y;
      const last = stops[stops.length - 1].y;
      return isDown ? y > first - host.state.height * .6 && y < last - 6 : y > first + 6 && y < last + host.state.height * .6;
    });
    document.documentElement.classList.toggle("is-staged", isStaged);
  }

  function refresh(nextBeats, nextZones) {
    const ordered = nextBeats.slice().sort((a, b) => a.y - b.y);
    const known = new Map(beats.map((beat) => [beat.key, beat]));
    beats = ordered.filter((beat, index) => !ordered[index + 1] || ordered[index + 1].y - beat.y > 90).map(function (beat) {
      const past = known.get(beat.key) || { weight: 1, seen: 0, visits: 0, isInside: false };
      return Object.assign(beat, { weight: past.weight, seen: past.seen, visits: past.visits, isInside: past.isInside });
    });
    zones = nextZones;
  }

  function init(options) {
    host = options;
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("touchstart", touchDown, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
  }

  return {
    init: init,
    refresh: refresh,
    step: step,
    go: go,
    halt: halt,
    isBusy: () => isDriving,
    isTravelling: () => Boolean(travel) && !travel.isLeap
  };
})();
