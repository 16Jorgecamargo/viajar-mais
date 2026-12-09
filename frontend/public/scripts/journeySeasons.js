Viajar.journeySeasons = (function () {
  const scroll = Viajar.scroll;
  const paper = Viajar.paperCanvas;
  const ui = Viajar.ui;
  const seasons = Viajar.seasons;
  const looks = {
    summer: { sky: "#f6c65c", tab: "#f6a82c", sun: { x: 55, y: 19, size: 1 }, fall: 0 },
    autumn: { sky: "#f0bf98", tab: "#e0782c", sun: { x: 51, y: 27, size: .92 }, fall: 26 },
    winter: { sky: "#b9d3e6", tab: "#8fb3c9", sun: { x: 47, y: 34, size: .7 }, fall: 34 },
    spring: { sky: "#dcc4e6", tab: "#c79ad6", sun: { x: 54, y: 22, size: .9 }, fall: 22 }
  };
  const narrowQuery = window.matchMedia("(max-width: 1180px)");
  const sprites = {};
  const flakes = [];
  const skies = [];
  const scenes = [];
  let stage;
  let item;
  let sun;
  let panels = [];
  let tabs = [];
  let current = -1;
  let position = 0;
  let gust = 0;
  let drift = 0;
  let lastDraw = 0;

  function whiten(image) {
    if (!image) return null;
    const canvas = paper.createCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function buildScenery() {
    const scenery = ui.byId("seasonsScenery");
    seasons.forEach(function (season) {
      const sky = ui.createElement("div", { class: "season-sky" });
      sky.style.backgroundColor = looks[season.id].sky;
      const scene = ui.createElement("img", { class: "season-scene", src: "assets/images/journey/season-" + season.id + ".webp", alt: "", width: 1900, height: 717, decoding: "async" });
      scenery.append(scene);
      scenes.push(scene);
      skies.push(sky);
    });
    scenery.prepend(...skies);
    sun = ui.byId("seasonsSun");
    ["autumn", "winter", "spring"].forEach(function (id) {
      paper.loadImage("assets/images/journey/icon-" + id + ".webp").then(function (image) {
        sprites[id] = id === "winter" ? whiten(image) : image;
        stage.request();
      });
    });
  }

  function paintScenery() {
    const from = Math.floor(position);
    const to = Math.min(seasons.length - 1, from + 1);
    const blend = scroll.smooth(scroll.range(position - from, .24, .76));
    scenes.forEach(function (scene, index) {
      const amount = index === from ? 1 : index === to ? blend : 0;
      scene.style.opacity = amount.toFixed(3);
      scene.style.visibility = amount > 0 ? "visible" : "hidden";
      skies[index].style.opacity = amount.toFixed(3);
    });
    const start = looks[seasons[from].id].sun;
    const end = looks[seasons[to].id].sun;
    const travel = scroll.smooth(position - from);
    const isNarrow = narrowQuery.matches;
    const sunX = scroll.mix(start.x, end.x, travel) + (isNarrow ? 34 : 0);
    const sunY = scroll.mix(start.y, end.y, travel) * (isNarrow ? .3 : 1) + (isNarrow ? 7 : 0);
    sun.style.transform = `translate3d(${sunX.toFixed(2)}vw, ${sunY.toFixed(2)}vh, 0) translate(-50%, -50%) scale(${scroll.mix(start.size, end.size, travel).toFixed(3)})`;
    ui.byId("seasonsScenery").style.setProperty("--pass", (position / (seasons.length - 1)).toFixed(4));
  }

  function build(width) {
    flakes.length = 0;
    const count = width < 760 ? 18 : 34;
    for (let index = 0; index < count; index += 1) {
      flakes.push({ x: index * .61803 % 1, y: index * .7548 % 1, size: .6 + (index * .37 % 1) * .7, speed: .05 + (index * .29 % 1) * .06, sway: 14 + (index * .53 % 1) * 30, turn: index * 1.7, spin: (index % 2 ? 1 : -1) * (.3 + (index * .23 % 1) * .7) });
    }
  }

  function draw(context, width, height, seconds) {
    const id = seasons[Math.max(0, current)].id;
    const image = sprites[id];
    const amount = looks[id].fall;
    if (!image || !amount || !seconds) return;
    const base = Math.max(16, Math.min(width, height) * .026);
    const delta = Math.min(.05, Math.max(0, seconds - lastDraw));
    lastDraw = seconds;
    gust *= Math.exp(-delta * 1.5);
    drift += gust * delta;
    flakes.slice(0, amount).forEach(function (flake, index) {
      const y = ((flake.y + seconds * flake.speed + drift * .16) % 1.12 - .06) * height;
      const x = ((flake.x + drift * .3 * flake.size) % 1.1 - .05) * width + Math.sin(seconds * .7 + flake.turn) * flake.sway;
      const tall = base * flake.size;
      context.save();
      context.translate(x, y);
      context.rotate(flake.turn + seconds * flake.spin);
      context.scale(Math.cos(seconds * flake.spin + index) * .35 + .65, 1);
      context.drawImage(image, -tall * image.width / image.height / 2, -tall / 2, tall * image.width / image.height, tall);
      context.restore();
    });
  }

  function choose(index, isSilent) {
    if (index === current) return;
    const previous = current;
    current = index;
    panels.forEach((panel, order) => panel.classList.toggle("is-current", order === index));
    tabs.forEach((tab, order) => tab.setAttribute("aria-pressed", String(order === index)));
    if (previous < 0) return;
    Viajar.journey.refreshScape();
    Viajar.motion.play(panels[index].querySelector(".season-name span"), [
      { transform: "translateY(" + (index > previous ? 112 : -112) + "%)" },
      { transform: "none" }
    ], { duration: 620, easing: Viajar.intro.smooth });
    Viajar.motion.play(panels[index].querySelector(".season-card"), [
      { transform: "translateY(" + (index > previous ? 2.4 : -2.4) + "rem)", opacity: 0 },
      { transform: "none", opacity: 1 }
    ], { duration: 460, easing: Viajar.intro.smooth });
    const cues = { summer: ["journey/drop", 1], autumn: ["journey/leaves", 1], winter: ["journey/frost", 1], spring: ["robin-2", 1] };
    const cue = cues[seasons[index].id];
    if (isSilent) Viajar.sound.play(cue[0]);
    else scroll.cue(cue[0], { gain: cue[1] }, 500);
  }

  function update(value) {
    if (scroll.isFlat()) {
      position = Math.max(0, current);
      paintScenery();
      stage.request();
      return;
    }
    position = scroll.clamp(value) * (seasons.length - .0001);
    const index = Math.min(seasons.length - 1, Math.floor(position));
    tabs.forEach((tab, order) => tab.style.setProperty("--fill", scroll.clamp(position - order).toFixed(3)));
    position = Math.min(seasons.length - 1, Math.max(0, position - .5));
    choose(index);
    paintScenery();
    stage.request();
  }

  function blow() {
    gust = 1.1;
  }

  function visit(index) {
    if (scroll.isFlat()) {
      position = index;
      choose(index, true);
      tabs.forEach((tab, order) => tab.style.setProperty("--fill", order === index ? "1" : "0"));
      paintScenery();
      stage.request();
      return;
    }
    Viajar.sound.play("tab");
    scroll.goToProgress(item, (index + .5) / seasons.length);
  }

  function couponLine(season) {
    if (!season.coupon) return null;
    const value = season.coupon.discountType === "percent" ? season.coupon.discountValue + "% de desconto" : Viajar.formatCents(season.coupon.discountValue) + " de desconto";
    return ui.createElement("p", { class: "season-coupon" }, [
      ui.createIcon("ticket", "0 0 24 24"),
      ui.createElement("span", { text: "Cupom " }),
      ui.createElement("strong", { text: season.coupon.code }),
      ui.createElement("span", { text: " · " + value })
    ]);
  }

  function buildPanels() {
    seasons.forEach(function (season, index) {
      const name = ui.createElement("h3", { class: "season-name" }, [ui.createElement("span", { text: season.label })]);
      const plan = ui.createElement("a", { class: "clay-button clay-button-small", href: Viajar.routes.myTrips() }, [ui.createElement("span", { text: "Planejar " + season.label.toLowerCase() })]);
      const ideas = season.places.length
        ? ui.createElement("ul", { class: "season-ideas" }, season.places.map((place) => ui.createElement("li", {}, [ui.createIcon("pin", "0 0 24 24"), ui.createElement("a", { href: place.href, text: place.name + ", " + place.regionName })])))
        : null;
      const panel = ui.createElement("div", { class: "season-panel" }, [name, ui.createElement("div", { class: "season-card" }, [
        season.months ? ui.createElement("p", { class: "season-months", text: season.months }) : null,
        season.text ? ui.createElement("p", { class: "season-text", text: season.text }) : null,
        couponLine(season),
        ideas,
        plan
      ])]);
      const tab = ui.createElement("button", { class: "season-tab", type: "button", "aria-pressed": "false", onClick: () => visit(index) }, [ui.createElement("img", { src: "assets/images/journey/icon-" + season.id + ".webp", alt: "", width: 100, height: 100 }), ui.createElement("span", { text: season.label })]);
      tab.style.setProperty("--season-color", (looks[season.id] || looks.summer).tab);
      ui.byId("seasonsPanels").append(panel);
      ui.byId("seasonsTabs").append(tab);
      panels.push(panel);
      tabs.push(tab);
    });
  }

  function init() {
    if (!seasons.length) return;
    buildPanels();
    buildScenery();
    stage = paper.createStage(ui.byId("seasonsCanvas"), { build: build, draw: draw });
    choose(0, true);
    item = scroll.track(ui.byId("seasons"), { mode: "pin", dwell: 420, beats: seasons.map((season, index) => (index + .5) / seasons.length), onArrive: blow, update: update });
  }

  return { init: init, mix: () => seasons.length ? seasons[Math.max(0, current)].mix : null };
})();
