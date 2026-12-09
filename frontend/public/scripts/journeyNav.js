Viajar.journeyNav = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  let nav;
  let stage;
  let chapters = [];
  let current = null;

  function setCurrent(id) {
    if (id === current) return;
    current = id;
    chapters.forEach(function (chapter) {
      if (chapter.id === id) chapter.link.setAttribute("aria-current", "true");
      else chapter.link.removeAttribute("aria-current");
    });
  }

  function update(state) {
    const stageHeight = stage.offsetHeight;
    const isSticky = !scroll.isFlat();
    const isCovered = isSticky && state.y > stageHeight * 1.12;
    if (!isCovered || !stage.classList.contains("is-covered")) {
      const lift = isSticky ? scroll.clamp(state.y / (state.height * 1.05)) : 0;
      stage.style.setProperty("--lift", lift.toFixed(4));
    }
    stage.classList.toggle("is-covered", isCovered);
    Viajar.scene.setCovered(isCovered);
    const middle = state.y + state.height * .45;
    let active = null;
    chapters.forEach(function (chapter) {
      if (chapter.item.top <= middle) active = chapter.id;
    });
    setCurrent(active);
    nav.style.setProperty("--trail", trailPosition(middle).toFixed(4));
  }

  function measureTrail() {
    const trail = nav.querySelector(".journey-trail").getBoundingClientRect();
    chapters.forEach(function (chapter) {
      const rect = chapter.link.getBoundingClientRect();
      chapter.x = trail.width && rect.width ? scroll.clamp((rect.left + rect.width / 2 - trail.left) / trail.width) : 0;
    });
  }

  function trailPosition(middle) {
    const points = chapters.map((chapter) => ({ y: chapter.item.top, x: chapter.x }));
    if (!points.length) return 0;
    if (!points.some((point) => point.x)) return scroll.clamp(scroll.state.y / scroll.state.total);
    if (middle <= points[0].y) return points[0].x * scroll.clamp(middle / points[0].y);
    for (let index = 0; index < points.length - 1; index += 1) {
      if (middle < points[index + 1].y) {
        return scroll.mix(points[index].x, points[index + 1].x, (middle - points[index].y) / (points[index + 1].y - points[index].y));
      }
    }
    const last = points[points.length - 1];
    return scroll.mix(last.x, 1, scroll.clamp((middle - last.y) / Math.max(1, scroll.state.total + scroll.state.height - last.y)));
  }

  function revealStage() {
    if (scroll.state.y < 4) return;
    stage.classList.remove("is-covered");
    Viajar.glide.halt();
    window.scrollTo({ top: 0, behavior: "instant" });
    scroll.measure();
  }

  function follow(event) {
    const link = event.target.closest('.journey a[href^="#"], .journey-nav a[href^="#"], .hero-cue');
    if (!link) return;
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    if (link.dataset.chapterLink === "top") {
      scroll.go(0);
      ui.byId("main").focus({ preventScroll: true });
      return;
    }
    scroll.goToScene(target);
    const heading = target.querySelector("h2");
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    history.replaceState(null, "", link.getAttribute("href"));
  }

  function init() {
    nav = ui.byId("journeyNav");
    stage = ui.byId("heroStage");
    chapters = Array.from(nav.querySelectorAll("[data-chapter]")).map(function (link) {
      const item = scroll.track(document.getElementById(link.dataset.chapter), { update: () => undefined });
      return { id: link.dataset.chapter, link: link, item: item, x: 0 };
    });
    measureTrail();
    window.addEventListener("resize", measureTrail);
    if (document.fonts) document.fonts.ready.then(measureTrail);
    scroll.onFrame(update);
    document.addEventListener("click", follow);
    stage.addEventListener("focusin", function () {
      if (stage.classList.contains("is-covered")) revealStage();
    });
  }

  return { init: init, revealStage: revealStage };
})();
