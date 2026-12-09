window.Deck = window.Deck || {};

Deck.flight = (function () {
  const bodyAxis = 20;
  const routes = {
    cover: { frames: [{ translate: "0 0", opacity: 1 }, { translate: "1150px -150px", offset: .55, opacity: 1 }, { translate: "2400px -60px", opacity: 1 }], duration: 9000, delay: 1400, flaps: 2.4 },
    identity: { frames: [{ translate: "0 0", opacity: 1, scale: "-1 1" }, { translate: "-1200px 120px", offset: .5, opacity: 1, scale: "-1 1" }, { translate: "-2400px 40px", opacity: 1, scale: "-1 1" }], duration: 9500, delay: 900, flaps: 2.2 },
    farewell: { frames: [{ translate: "0 0", opacity: 1, scale: "1" }, { translate: "1100px -200px", offset: .6, opacity: 1, scale: ".8" }, { translate: "2300px -420px", opacity: 1, scale: ".55" }], duration: 10000, delay: 2000, flaps: 2.6 }
  };
  const active = new Set();
  let frame = 0;

  function build(holder) {
    if (holder.dataset.ready) return;
    holder.dataset.ready = "true";
    holder.innerHTML = '<div class="flyer-body"><img class="flyer-wing flyer-down" src="../assets/images/journey/bird-wing-down.webp" alt=""><img src="../assets/images/journey/bird-body.webp" alt=""><img class="flyer-wing flyer-up" src="../assets/images/journey/bird-wing-up.webp" alt=""></div>';
  }

  function tick(time) {
    active.forEach(function (bird) {
      const seconds = time / 1000;
      const phase = seconds * Math.PI * 2 * bird.flaps;
      const lift = .36 + Math.sin(phase) * .62;
      const stroke = Math.cos(phase);
      const raised = lift >= 0;
      const span = Math.max(.05, Math.min(1.04, Math.abs(lift) * (1 - Math.max(0, stroke) * .12)));
      const sweep = stroke * (raised ? 7 : -7);
      const depth = 1 + (1 - Math.min(1, Math.abs(lift))) * .07;
      const edge = Math.abs(lift) < .06;
      const transform = "rotate(" + -bodyAxis + "deg) scale(" + depth.toFixed(3) + ", " + span.toFixed(3) + ") skewX(" + sweep.toFixed(2) + "deg) rotate(" + bodyAxis + "deg)";
      bird.up.style.opacity = raised && !edge ? "1" : "0";
      bird.down.style.opacity = !raised && !edge ? "1" : "0";
      if (raised) bird.up.style.transform = transform;
      else bird.down.style.transform = transform;
      const bob = Math.sin(seconds * 1.1) * 4 + Math.sin(phase - .5) * 3.4;
      bird.body.style.transform = "translate3d(0, " + bob.toFixed(2) + "px, 0)";
    });
    frame = active.size ? requestAnimationFrame(tick) : 0;
  }

  function launch(holder) {
    build(holder);
    const route = routes[holder.dataset.flight];
    if (!route || !Deck.effects.isEnabled()) return;
    const bird = { holder: holder, flaps: route.flaps, up: holder.querySelector(".flyer-up"), down: holder.querySelector(".flyer-down"), body: holder.querySelector(".flyer-body") };
    const animation = holder.animate(route.frames, { duration: route.duration, delay: route.delay, easing: "cubic-bezier(.45, .05, .55, .95)", fill: "both" });
    active.add(bird);
    if (!frame) frame = requestAnimationFrame(tick);
    setTimeout(() => Deck.sound.play("journey/wings", { gain: .9 }), route.delay + 300);
    animation.finished.then(() => active.delete(bird)).catch(() => active.delete(bird));
  }

  function land(root) {
    active.forEach(function (bird) {
      if (root.contains(bird.holder)) active.delete(bird);
    });
  }

  return { launch: launch, land: land };
})();
