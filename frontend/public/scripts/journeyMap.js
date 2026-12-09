Viajar.journeyMap = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const state = Viajar.paranaMap;
  const start = .155;
  const finish = .955;
  const base = .625;
  const opening = { seen: .068, from: .078, to: .126, read: .136 };
  const smallQuery = window.matchMedia("(max-width: 1180px)");
  const stops = [];

  function buildStops() {
    stops.splice(0, stops.length, ...Viajar.regions.filter((region) => state.regions[region.id] && region.landmark).map(function (region) {
      const shape = state.regions[region.id];
      return {
        region: region,
        shape: shape,
        count: Viajar.citiesIn(region.id).length,
        places: Viajar.destinationsIn(region.id),
        x: (shape.box[0] + shape.box[2] / 2) / 100,
        y: (shape.box[1] + shape.box[3] / 2) / 100,
        width: shape.box[2] / 100,
        height: shape.box[3] / 100,
        zoom: 1.6
      };
    }));
  }
  let item;
  let view;
  let board;
  let card;
  let reveal;
  let sheet;
  let copy;
  let clouds = [];
  let routeLength = 1;
  let current = -1;
  let hovered = -1;
  let buttons = [];
  let stopLengths = [];

  function share() {
    return (finish - start) / stops.length;
  }

  function anchor(stop) {
    return [stop.region.landmark.x / 100 * state.width, stop.region.landmark.y / 100 * state.height];
  }

  function curve() {
    const points = stops.map(anchor);
    let path = "M" + points[0].join(" ");
    for (let index = 0; index < points.length - 1; index += 1) {
      const before = points[Math.max(0, index - 1)];
      const from = points[index];
      const to = points[index + 1];
      const after = points[Math.min(points.length - 1, index + 2)];
      const first = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6];
      const second = [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6];
      path += "C" + [first, second, to].map((point) => point.map((value) => value.toFixed(1)).join(" ")).join(" ");
    }
    return path;
  }

  function buildRoute() {
    const path = curve();
    document.querySelectorAll(".map-route path").forEach((element) => element.setAttribute("d", path));
    reveal = ui.byId("mapRouteReveal");
    routeLength = reveal.getTotalLength();
    reveal.style.strokeDasharray = routeLength + " " + routeLength;
    stopLengths = stops.map(function (stop) {
      const target = anchor(stop);
      let best = 0;
      let distance = Infinity;
      for (let step = 0; step <= 500; step += 1) {
        const point = reveal.getPointAtLength(routeLength * step / 500);
        const gap = Math.hypot(point.x - target[0], point.y - target[1]);
        if (gap < distance) {
          distance = gap;
          best = step / 500;
        }
      }
      return best;
    });
  }

  function buildPieces() {
    const namespace = "http://www.w3.org/2000/svg";
    stops.forEach(function (stop, index) {
      const box = stop.shape.box;
      const piece = ui.createElement("img", { class: "map-piece", src: "assets/images/journey/region-" + stop.region.id + ".webp", alt: "", width: stop.shape.size[0], height: stop.shape.size[1], decoding: "async" });
      piece.style.left = box[0] + "%";
      piece.style.top = box[1] + "%";
      piece.style.width = box[2] + "%";
      const landmark = ui.createElement("div", { class: "map-landmark" }, [
        ui.createElement("img", { src: "assets/images/journey/landmark-" + stop.region.landmark.image + ".webp", alt: "", decoding: "async" })
      ]);
      landmark.style.left = stop.region.landmark.x + "%";
      landmark.style.top = stop.region.landmark.y + "%";
      landmark.style.width = stop.region.landmark.width + "%";
      const hit = document.createElementNS(namespace, "path");
      hit.setAttribute("d", stop.shape.outline);
      hit.addEventListener("click", () => visit(index));
      hit.addEventListener("pointerenter", () => hover(index));
      hit.addEventListener("pointerleave", () => hover(-1));
      ui.byId("mapPieces").append(piece);
      ui.byId("mapLandmarks").append(landmark);
      ui.byId("mapHits").append(hit);
      stop.piece = piece;
      stop.landmark = landmark;
      stop.flags = stop.places.filter((place) => place.spot || Viajar.findCity(place.city)).map(function (place) {
        const city = Viajar.findCity(place.city);
        const spot = place.spot || [city.x, city.y];
        const flag = ui.createElement("button", { class: "map-flag", type: "button", tabindex: "-1", "aria-hidden": "true", onClick: () => Viajar.panels.showDestination(place.id, flag) }, [
          ui.createElement("span", { class: "map-flag-name", text: place.name }),
          ui.createElement("img", { src: "assets/images/journey/pin.webp", alt: "", width: 92, height: 113 })
        ]);
        flag.style.left = spot[0] / state.width * 100 + "%";
        flag.style.top = spot[1] / state.height * 100 + "%";
        ui.byId("mapFlags").append(flag);
        return flag;
      });
    });
  }

  function buildList() {
    stops.forEach(function (stop, index) {
      const button = ui.createElement("button", { class: "map-stop", type: "button", onClick: () => visit(index) }, [
        ui.createElement("strong", { text: stop.region.name }),
        ui.createElement("span", { text: Viajar.plural(stop.count, "município", "municípios") })
      ]);
      ui.byId("mapStops").append(ui.createElement("li", {}, [button]));
      buttons.push(button);
    });
  }

  function hover(index) {
    if (index === hovered) return;
    hovered = index;
    stops.forEach((stop, order) => stop.piece.classList.toggle("is-hovered", order === index));
    board.classList.toggle("has-hover", index >= 0);
    if (index >= 0 && !scroll.isFlat()) scroll.cue("journey/sheet", { gain: .32, rate: 1.24, pan: stops[index].x - .5 }, 140);
  }

  function fillCard(stop) {
    const place = stop.places[0];
    const image = ui.byId("mapCardImage");
    ui.byId("mapCardBefore").src = image.getAttribute("src");
    if (place) image.src = place.image;
    ui.byId("mapCardTitle").textContent = stop.region.name;
    ui.byId("mapCardText").textContent = stop.region.text;
    ui.byId("mapCardCounts").textContent = [Viajar.plural(stop.region.accommodationCount, "hospedagem", "hospedagens"), Viajar.plural(stop.region.experienceCount, "experiência", "experiências")].join(" · ");
    ui.byId("mapCardPlaces").replaceChildren(...stop.places.map(function (destination) {
      return ui.createElement("li", {}, [ui.createElement("a", { class: "map-place", href: destination.href, text: destination.name })]);
    }));
    ui.byId("mapCardOpen").querySelector("span").textContent = "Ver os " + stop.count + " municípios";
  }

  function choose(index, isSilent) {
    if (index === current) return;
    const previous = current;
    current = index;
    const stop = stops[index];
    fillCard(stop);
    buttons.forEach(function (element, order) {
      if (order === index) element.setAttribute("aria-current", "true");
      else element.removeAttribute("aria-current");
    });
    if (smallQuery.matches && buttons[index].offsetParent) {
      const list = buttons[index].closest("ol");
      list.scrollTo({ left: buttons[index].offsetLeft - list.clientWidth / 2 + buttons[index].offsetWidth / 2 });
    }
    if (previous < 0 || isSilent) return;
    const isForward = index > previous;
    Viajar.motion.play(ui.byId("mapCardImage"), [
      { clipPath: isForward ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
      { clipPath: "inset(0 0 0 0)" }
    ], { duration: 520, easing: Viajar.intro.smooth });
    Viajar.motion.play(ui.byId("mapCardBody"), [
      { transform: "translateY(.8rem)", opacity: .35 },
      { transform: "none", opacity: 1 }
    ], { duration: 320, easing: "ease-out" });
    scroll.cue("flick", { pan: stop.x * 1.2 - .6, rate: .84 + index * .02, gain: .8 }, 160);
    Viajar.journey.refreshScape();
  }

  function fit() {
    const isSmall = smallQuery.matches;
    const width = board.offsetWidth * base;
    const height = board.offsetHeight * base;
    const roomX = view.clientWidth * (isSmall ? .86 : .46);
    const roomY = view.clientHeight * (isSmall ? .34 : .54);
    stops.forEach(function (stop) {
      stop.zoom = Viajar.motion.clamp(Math.min(roomX / (stop.width * width), roomY / (stop.height * height)), 1.2, isSmall ? 2.5 : 2.1);
    });
  }

  function camera(progress) {
    const tour = scroll.range(progress, start, finish);
    const position = tour * stops.length - .5;
    const from = Math.max(0, Math.min(stops.length - 1, Math.floor(position)));
    const to = Math.min(stops.length - 1, from + 1);
    const blend = scroll.smooth(scroll.range(position - from, .26, .74));
    const focus = scroll.smooth(scroll.range(progress, start - .01, start + .045)) * (1 - scroll.smooth(scroll.range(progress, finish, 1)));
    const close = scroll.mix(stops[from].zoom, stops[to].zoom, blend) - Math.sin(blend * Math.PI) * .18;
    return {
      x: scroll.mix(.5, scroll.mix(stops[from].x, stops[to].x, blend), focus),
      y: scroll.mix(.5, scroll.mix(stops[from].y, stops[to].y, blend), focus),
      zoom: scroll.mix(1, close, focus),
      focus: focus,
      blend: blend,
      position: position,
      from: from
    };
  }

  function raise(progress, sight) {
    stops.forEach(function (stop, index) {
      const near = Math.max(0, 1 - Math.abs(sight.position - index) * 1.7);
      const lift = scroll.smooth(near) * sight.focus;
      const mark = .004 + index * .0042;
      const pop = scroll.range(progress, mark, mark + .024);
      const standing = pop <= 0 ? 0 : pop >= 1 ? 1 : Viajar.motion.ease.outBack(pop);
      stop.piece.style.visibility = lift > .004 || hovered === index ? "visible" : "hidden";
      stop.piece.style.setProperty("--lift", lift.toFixed(3));
      stop.landmark.style.setProperty("--fold", ((1 - standing) * -90).toFixed(2) + "deg");
      stop.landmark.style.setProperty("--lift", lift.toFixed(3));
      stop.landmark.style.visibility = standing > 0 ? "visible" : "hidden";
      stop.landmark.classList.toggle("is-near", lift > .5);
      const shown = scroll.range(lift, .45, .85);
      stop.flags.forEach(function (flag, order) {
        const amount = scroll.range(shown, order * .2, .5 + order * .2);
        flag.style.visibility = amount > .01 ? "visible" : "hidden";
        flag.style.opacity = scroll.range(amount, 0, .4).toFixed(2);
        flag.style.setProperty("--drop", ((1 - Viajar.motion.ease.outBack(amount)) * -5).toFixed(2) + "rem");
      });
    });
  }

  function flatten() {
    board.style.transform = "";
    board.style.setProperty("--zoom", "1");
    reveal.style.strokeDashoffset = "0";
    card.style.transform = "";
    card.style.opacity = "";
    card.style.translate = "";
    card.style.visibility = "";
    sheet.style.translate = "";
    copy.style.translate = "";
    stops.forEach(function (stop) {
      stop.piece.style.visibility = "";
      stop.piece.style.setProperty("--lift", "0");
      stop.landmark.style.setProperty("--fold", "0deg");
      stop.landmark.style.setProperty("--lift", "0");
      stop.landmark.style.visibility = "";
      stop.flags.forEach((flag) => { flag.style.visibility = "hidden"; });
    });
  }

  function update(progress, previous) {
    if (scroll.isFlat()) {
      flatten();
      return;
    }
    const isSmall = smallQuery.matches;
    const sight = camera(progress);
    const settle = scroll.smooth(scroll.range(progress, opening.from, opening.to));
    const scale = scroll.mix(isSmall ? .645 : .79, sight.zoom * base, settle);
    const shift = (1 - settle) * (view.clientWidth / 2 - board.offsetLeft - board.offsetWidth / 2);
    const width = board.offsetWidth * scale;
    const height = board.offsetHeight * scale;
    const entry = scroll.smooth(scroll.range(progress, 0, opening.seen));
    const x = shift - (sight.x - .5) * width;
    const y = -(sight.y - .5) * height - sight.focus * view.clientHeight * (isSmall ? .03 : .075);
    const tilt = (1 - entry) * 24 + Math.sin(sight.blend * Math.PI) * 4 * sight.focus;
    const roll = (1 - entry) * -3 + (sight.x - .5) * -3 * sight.focus;
    board.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${tilt.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    board.style.setProperty("--zoom", scale.toFixed(3));
    board.style.setProperty("--roll", (-roll).toFixed(2) + "deg");
    raise(progress, sight);
    stops.forEach(function (stop, index) {
      if (scroll.crossed(previous, progress, .01 + index * .0042) > 0) scroll.cue("journey/plop", { rate: .86 + index * .045, gain: .5, pan: stop.x - .5 }, 50);
    });
    choose(Math.max(0, Math.min(stops.length - 1, Math.floor(scroll.range(progress, start, finish) * stops.length))));
    const traveled = scroll.mix(stopLengths[sight.from], stopLengths[Math.min(stops.length - 1, sight.from + 1)], sight.blend);
    const shown = progress < start ? 0 : Math.max(traveled, progress > finish ? 1 : 0);
    reveal.style.strokeDashoffset = (routeLength * (1 - shown)).toFixed(1);
    const away = (settle - 1) * (isSmall ? sheet.offsetHeight : sheet.offsetWidth) * 1.12;
    sheet.style.translate = copy.style.translate = isSmall ? `0 ${away.toFixed(1)}px` : `${away.toFixed(1)}px 0`;
    const turn = scroll.crossed(previous, progress, opening.from + .012);
    if (turn) scroll.cue("journey/sheet", { gain: .6, rate: turn > 0 ? 1 : 1.12, pan: isSmall ? 0 : -.6 }, 300);
    const cardIn = scroll.smooth(scroll.range(progress, start - .015, start + .03));
    card.style.opacity = cardIn > .02 ? "1" : "0";
    card.style.translate = "0 " + ((1 - cardIn) * 120).toFixed(1) + "%";
    card.style.visibility = cardIn > .02 ? "visible" : "hidden";
    clouds.forEach(function (cloud, order) {
      const way = order === 1 ? -1 : 1;
      cloud.style.transform = `translate3d(${(way * progress * (34 + order * 16)).toFixed(2)}vw, ${(sight.focus * way * -14).toFixed(2)}vh, 0) scale(${(1 + sight.focus * .8).toFixed(3)})`;
    });
  }

  function greet(order) {
    const stop = stops[order - 2];
    if (!stop) return;
    Viajar.motion.play(stop.landmark.querySelector("img"), [
      { transform: "none" },
      { transform: "translateY(-9%) scale(1.05, .97)", offset: .35 },
      { transform: "translateY(0) scale(1.07, .91)", offset: .68 },
      { transform: "none" }
    ], { duration: 620, easing: "ease-out" });
    scroll.cue("journey/pin", { rate: .94 + (order - 2) * .03, gain: .7, pan: stop.x - .5 }, 300);
  }

  function visit(index) {
    const stop = stops[index];
    ui.byId("mapStatus").textContent = stop.region.name + ", " + Viajar.plural(stop.count, "município", "municípios") + ". " + stop.region.text;
    Viajar.sound.play("journey/pin", { rate: .94 + index * .03 });
    if (scroll.isFlat()) {
      choose(index, true);
      return;
    }
    scroll.goToProgress(item, start + share() * (index + .5));
  }

  function visitRegion(id) {
    const index = stops.findIndex((stop) => stop.region.id === id);
    if (index < 0) return;
    if (scroll.isFlat()) scroll.goToScene(ui.byId("explore-map"));
    visit(index);
  }

  function measureCopy() {
    const stage = ui.byId("mapStage");
    stage.style.setProperty("--map-copy", stage.querySelector(".map-copy").offsetHeight + "px");
  }

  function init() {
    board = ui.byId("mapBoard");
    view = board.parentElement;
    card = ui.byId("mapCard");
    sheet = document.querySelector(".map-sheet");
    copy = document.querySelector(".map-copy");
    clouds = Array.from(document.querySelectorAll(".map-cloud"));
    buildStops();
    if (!stops.length) return;
    ui.byId("mapLead").textContent = "São 399 municípios em " + Viajar.plural(stops.length, "região", "regiões") + ". Role para passar por todas ou escolha uma.";
    buildPieces();
    buildList();
    buildRoute();
    choose(0, true);
    fit();
    item = scroll.track(ui.byId("explore-map"), { mode: "pin", dwell: 320, scene: opening.read, beats: [opening.seen, opening.read].concat(stops.map((stop, index) => start + share() * (index + .5)), [.998]), onArrive: greet, update: update });
    measureCopy();
    new ResizeObserver(function () {
      fit();
      item.isDirty = true;
    }).observe(view);
    new ResizeObserver(measureCopy).observe(copy);
    copy.addEventListener("focusin", function () {
      if (item.value < opening.to) scroll.goToProgress(item, opening.read);
    });
    ui.byId("mapCardOpen").addEventListener("click", () => Viajar.panels.showRegion(stops[current].region.id, card));
  }

  return { init: init, visitRegion: visitRegion, mix: () => stops.length ? stops[Math.max(0, current)].region.mix : null };
})();
