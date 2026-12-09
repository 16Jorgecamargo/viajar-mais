Viajar.journey = (function () {
  const scroll = Viajar.scroll;
  const motion = Viajar.motion;
  const mixes = {
    featured: { ambience: .8, forest: .45 },
    benefits: { ambience: .6, forest: .6 },
    map: () => Viajar.journeyMap.mix(),
    serra: { mountain: .9, forest: .4 },
    stays: { campfire: .6, crickets: .35 },
    planner: { cafe: .7 },
    stories: { forest: .8, cafe: .3 },
    newsletter: { cafe: .5, grove: .4 },
    seasons: () => Viajar.journeySeasons.mix(),
    booking: { cafe: .55, forest: .3 },
    postcard: { cafe: .6, waves: .3 },
    loyalty: { grove: 1, forest: .3 },
    suggestions: { forest: 1 },
    partner: { grove: .8, forest: .3 },
    letter: { grove: .5, crickets: .5 },
    night: { crickets: 1 }
  };
  let sections = [];
  let activeScape = null;

  function splitWords() {
    document.querySelectorAll("[data-words]").forEach(function (heading) {
      const words = heading.textContent.trim().split(/\s+/);
      heading.setAttribute("aria-label", words.join(" "));
      heading.replaceChildren(...words.flatMap(function (word, index) {
        const span = document.createElement("span");
        span.className = "word";
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--word", index);
        const ink = document.createElement("span");
        ink.className = "word-ink";
        ink.textContent = word;
        span.append(ink);
        return index ? [document.createTextNode(" "), span] : [span];
      }));
    });
  }

  function watchReveals() {
    document.querySelectorAll(".journey-lead:not(.map-copy .journey-lead), .planner-list, .planner-actions, .reserve-trail, .postcard-form, .loyalty-count, .taste-row, .partner-actions, .question-list, .story-list, .letter-card").forEach(function (element) {
      element.dataset.rise = "";
    });
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-seen");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll("[data-words], [data-rise]").forEach((element) => observer.observe(element));
  }

  function layers() {
    document.querySelectorAll("[data-layer]").forEach(function (layer) {
      const depth = Number(layer.dataset.layer);
      const owner = layer.closest(".journey-section");
      scroll.track(owner, {
        mode: "enter", span: 1.4,
        update: function (value) {
          layer.style.setProperty("--layer-y", scroll.isFlat() ? "0" : scroll.mix(-depth * 11, depth * 4, value).toFixed(2) + "rem");
        }
      });
    });
  }

  function growBenefits() {
    const list = Array.from(document.getElementById("benefitList").children);
    const section = document.getElementById("benefits");
    let hasGrown = false;
    function tour(value, previous, item) {
      if (!item.isHeld) {
        list.forEach((element) => element.classList.remove("is-lit"));
        if (hasGrown || !scroll.isFlat() && value < .3) return;
        hasGrown = true;
        list.forEach((element, index) => setTimeout(() => element.classList.add("is-grown"), index * 110));
        return;
      }
      hasGrown = false;
      const lit = value > .93 ? -1 : Math.floor(scroll.range(value, .03, .93) * list.length);
      list.forEach(function (element, index) {
        const mark = .03 + index * .18;
        element.classList.toggle("is-grown", value >= mark);
        element.classList.toggle("is-lit", value >= mark && index === lit);
        if (scroll.crossed(previous, value, mark) > 0) scroll.cue("journey/plop", { rate: .92 + index * .07, gain: .55, pan: index * .3 - .6 }, 60);
      });
    }
    scroll.track(section, { mode: "hold", wrap: document.getElementById("benefitsHold"), flatValue: 1, beats: [.5, 1], dwell: 260, update: tour });
  }

  function hopTrail() {
    motion.play(document.querySelector(".journey-trail-pin"), [
      { translate: "0 0" }, { translate: "0 -.9rem", offset: .4 }, { translate: "0 0" }
    ], { duration: 420, easing: "cubic-bezier(.3, 1.4, .5, 1)" });
  }

  function warmImages() {
    const load = () => document.querySelectorAll(".journey img").forEach((image) => image.decode && image.decode().catch(() => undefined));
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 1200);
  }

  function currentScape() {
    const middle = scroll.state.y + scroll.state.height * .55;
    const found = sections.filter((section) => section.item.top <= middle);
    return found.length ? found[found.length - 1].scape : null;
  }

  function refreshScape() {
    const mix = activeScape ? mixes[activeScape] : { ambience: 1 };
    const resolved = typeof mix === "function" ? mix() : mix;
    Viajar.soundscape.set(resolved || { ambience: 1 });
  }

  function watchScape() {
    sections = Array.from(document.querySelectorAll("[data-scape]")).map((element) => ({ scape: element.dataset.scape, item: scroll.track(element, { update: () => undefined }) }));
    scroll.onFrame(function () {
      const next = currentScape();
      if (next === activeScape) return;
      activeScape = next;
      refreshScape();
      if (next && next !== "featured") scroll.cue("journey/sheet", { gain: .65 }, 1600);
    });
  }

  function init() {
    document.documentElement.classList.add("js-journey");
    splitWords();
    Viajar.soundscape.init();
    Viajar.journeyPlanner.init();
    Viajar.journeyLoyalty.init();
    Viajar.journeyPartner.init();
    Viajar.journeyQuestions.init();
    Viajar.newsletter.init();
    Viajar.journeyFarewell.init();
    Viajar.journeyNav.init();
    layers();
    scroll.track(document.getElementById("featured"), { beats: ["center"], dwell: 420, update: () => undefined });
    growBenefits();
    watchReveals();
    watchScape();
    scroll.onArrive(hopTrail);
    Viajar.journeyBird.init();
    scroll.init();
    if (document.readyState === "complete") warmImages();
    else window.addEventListener("load", warmImages);
  }

  function initData() {
    Viajar.journeyMap.init();
    Viajar.journeySeasons.init();
    Viajar.journeyStays.init();
    Viajar.journeyTrain.init();
    Viajar.journeyBooking.init();
    Viajar.journeyPostcard.init();
    Viajar.journeySuggestions.init();
    Viajar.journeyStories.init();
    Viajar.journeyPartner.fill();
    Viajar.journeyFarewell.fill();
    Viajar.journeyBenefits.fill();
    scroll.measure();
    refreshScape();
  }

  return { init: init, initData: initData, refreshScape: refreshScape };
})();
