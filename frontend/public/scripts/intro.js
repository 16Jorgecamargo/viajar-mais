Viajar.intro = (function () {
  const motion = Viajar.motion;
  const spring = "linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)";
  const bounce = "linear(0, .004, .016, .035, .063, .098, .141 13.6%, .25, .391, .563, .765, 1, .891 40.9%, .848, .813, .785, .766, .754, .75, .754, .766, .785, .813, .848, .891 68.2%, 1 72.7%, .973, .953, .941, .938, .941, .953, .973, 1, .988, .984, .988, 1)";
  const smooth = "cubic-bezier(.16, 1, .3, 1)";
  const effects = {
    unfurl: { frames: [{ translate: "0 -130%" }, { translate: "0 0" }], duration: 950, easing: smooth },
    sunrise: { frames: [{ translate: "0 62vh", opacity: 0 }, { opacity: 1, offset: .3 }, { translate: "0 0", opacity: 1 }], duration: 2200, easing: smooth },
    cloud: { frames: [{ opacity: 0, translate: "9rem 0" }, { opacity: 1, translate: "0 0" }], duration: 1500, easing: smooth },
    hill: { frames: [{ translate: "0 70vh" }, { translate: "0 0" }], duration: 1250, easing: smooth },
    sprout: { frames: [{ scale: ".2", rotate: "-38deg", opacity: 0 }, { opacity: 1, offset: .2 }, { scale: "1", rotate: "0deg", opacity: 1 }], duration: 1300, easing: spring },
    sproutRight: { frames: [{ scale: ".3", rotate: "34deg", opacity: 0 }, { opacity: 1, offset: .2 }, { scale: "1", rotate: "0deg", opacity: 1 }], duration: 1400, easing: spring },
    bloom: { frames: [{ scale: "0", rotate: "-30deg" }, { scale: "1", rotate: "0deg" }], duration: 1300, easing: spring },
    drop: { frames: [{ opacity: 0, translate: "0 -9rem" }, { opacity: 1, offset: .3 }, { opacity: 1, translate: "0 0" }], duration: 900, easing: spring },
    letter: { frames: [{ opacity: 0, translate: "0 .75em", rotate: "14deg" }, { opacity: 1, offset: .35 }, { opacity: 1, translate: "0 0", rotate: "0deg" }], duration: 950, easing: spring },
    rise: { frames: [{ opacity: 0, translate: "0 2.4rem" }, { opacity: 1, translate: "0 0" }], duration: 750, easing: smooth },
    unroll: { frames: [{ clipPath: "inset(0 92% 0 0 round 4.4rem)", opacity: 0 }, { opacity: 1, offset: .15 }, { clipPath: "inset(0 0 0 0 round 4.4rem)", opacity: 1 }], duration: 900, easing: smooth },
    tabUp: { frames: [{ translate: "0 110%", opacity: 0 }, { opacity: 1, offset: .12 }, { translate: "0 0", opacity: 1 }], duration: 850, easing: spring },
    pop: { frames: [{ opacity: 0, scale: ".2" }, { opacity: 1, offset: .25 }, { opacity: 1, scale: "1" }], duration: 900, easing: spring },
    unfold: { frames: [{ opacity: 0, transform: "perspective(90rem) rotateX(-84deg)" }, { opacity: 1, offset: .2 }, { opacity: 1, transform: "perspective(90rem) rotateX(0deg)" }], duration: 1150, easing: spring },
    hang: { frames: [{ translate: "0 -60rem" }, { translate: "0 0" }], duration: 1250, easing: spring },
    seed: { frames: [{ translate: "0 -100rem", rotate: "-120deg" }, { translate: "0 0", rotate: "0deg" }], duration: 1300, easing: bounce }
  };
  const score = [
    { targets: ".journey-nav", effect: "unfurl", at: 0 },
    { targets: ".journey-nav-brand img", effect: "bloom", at: 420 },
    { targets: ".journey-nav-chapters li", effect: "drop", at: 460, stagger: 45 },
    { targets: ".nav-tools > *", effect: "drop", at: 620, stagger: 60 },
    { targets: ".hero-sun-motion", effect: "sunrise", at: 120 },
    { targets: ".hero-cloud", effect: "cloud", at: 520, stagger: 130 },
    { targets: ".title-letter", effect: "letter", at: 420, stagger: 42 },
    { targets: ".hero-hill", effect: "hill", at: 180, stagger: 120 },
    { targets: ".hero-foliage-left", effect: "sprout", at: 780 },
    { targets: ".hero-foliage-right", effect: "sproutRight", at: 900 },
    { targets: ".hero-text", effect: "rise", at: 980 },
    { targets: ".search-bar", effect: "unroll", at: 860, cue: { name: "tab", after: 120, rate: .85, gain: .55 } },
    { targets: ".tabs", effect: "tabUp", at: 1180 },
    { targets: ".field, .search-submit", effect: "pop", at: 1180, stagger: 80 },
    { targets: ".hero-cue", effect: "rise", at: 1700 },
    { targets: ".section-header > *", effect: "rise", at: 0, stagger: 80, group: ".featured .destinations" },
    { targets: ".category-list li", effect: "pop", at: 180, stagger: 75, group: ".featured .destinations" },
    { targets: ".card-track > li", effect: "unfold", at: 360, stagger: 120, group: ".featured .destinations", cue: { name: "flick", after: 60, gain: .5, repeat: 3 } },
    { targets: ".dots", effect: "rise", at: 800, group: ".featured .destinations" },
    { targets: ".tag-drop", effect: "hang", at: 0, group: ".luggage-tag", landing: 320, cue: { name: "buckle", after: 280, gain: .7 } },
    { targets: ".tag-peg", effect: "pop", at: 60, group: ".luggage-tag" },
    { targets: ".tag-leaf-motion", effect: "sprout", at: 900, group: ".luggage-tag" },
    { targets: ".tag-foliage-motion", effect: "sproutRight", at: 100, group: ".luggage-tag" },
    { targets: ".seed-back-motion", effect: "seed", at: 700, group: ".luggage-tag", cue: { name: "seed", after: 480 } },
    { targets: ".seed-front-motion", effect: "seed", at: 900, group: ".luggage-tag", cue: { name: "seed", after: 480, rate: 1.12 } }
  ];

  function splitTitle() {
    const title = document.getElementById("heroTitle");
    title.setAttribute("aria-label", title.innerText.replace(/\s+/g, " ").trim());
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      const fragment = document.createDocumentFragment();
      Array.from(node.textContent.trim()).forEach(function (character) {
        const letter = document.createElement("span");
        letter.className = character === " " ? "title-space" : "title-letter";
        letter.setAttribute("aria-hidden", "true");
        letter.textContent = character;
        fragment.append(letter);
      });
      node.replaceWith(fragment);
    });
  }

  function isBelowFold(element) {
    return element.getBoundingClientRect().top > window.innerHeight * .8;
  }

  function playEntry(entry, baseDelay) {
    const effect = effects[entry.effect];
    document.querySelectorAll(entry.targets).forEach(function (element, index) {
      motion.play(element, effect.frames, {
        duration: effect.duration,
        easing: effect.easing,
        delay: baseDelay + index * (entry.stagger || 0)
      });
    });
    if (entry.landing) setTimeout(() => Viajar.wind.swingTag(45), baseDelay + entry.landing);
  }

  function playCue(entry) {
    const cue = entry.cue;
    if (!cue) return;
    for (let index = 0; index < (cue.repeat || 1); index += 1) {
      const delay = (entry.at + cue.after + index * (entry.stagger || 0)) / 1000;
      Viajar.sound.play(cue.name, { delay: delay, rate: cue.rate, gain: cue.gain });
    }
  }

  function playWhenVisible(selector, entries) {
    const group = document.querySelector(selector);
    const firstStart = Math.min(...entries.map((entry) => entry.at));
    group.classList.add("is-waiting");
    const observer = new IntersectionObserver(function (records) {
      if (!records[0].isIntersecting) return;
      observer.disconnect();
      group.classList.remove("is-waiting");
      entries.forEach(function (entry) {
        playEntry(entry, entry.at - firstStart);
        playCue(entry);
      });
    }, { threshold: .18 });
    observer.observe(group);
  }

  function run() {
    document.documentElement.classList.remove("intro-pending");
    if (!motion.isEnabled()) return;
    const waiting = new Map();
    score.forEach(function (entry) {
      const group = entry.group && document.querySelector(entry.group);
      if (group && isBelowFold(group)) waiting.set(entry.group, (waiting.get(entry.group) || []).concat(entry));
      else {
        playEntry(entry, entry.at);
        playCue(entry);
      }
    });
    waiting.forEach((entries, selector) => playWhenVisible(selector, entries));
  }

  return { run: run, splitTitle: splitTitle, spring: spring, smooth: smooth };
})();
