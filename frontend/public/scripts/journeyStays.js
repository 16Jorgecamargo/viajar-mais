Viajar.journeyStays = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const types = Viajar.stayTypes;
  const start = .1;
  const finish = .97;
  const shownByType = new Map();
  let item;
  let sheet;
  let rope;
  let home;
  let lowered = 1;
  let keys = [];
  let current = -1;

  function share() {
    return (finish - start) / types.length;
  }

  function cheapest(type) {
    const prices = Viajar.staysOf(type.id).map((stay) => stay.priceCents).filter((value) => Number.isFinite(value));
    return prices.length ? Math.min.apply(null, prices) : null;
  }

  function shownStay() {
    const list = Viajar.staysOf(types[current].id);
    return list[(shownByType.get(current) || 0) % list.length];
  }

  function buildKeys() {
    types.forEach(function (type, index) {
      const key = ui.createElement("button", { class: "stay-key", type: "button", "aria-pressed": "false", onClick: () => visit(index) }, [
        ui.createElement("span", { class: "stay-key-tag" }, [
          ui.createElement("img", { src: "assets/images/tag.webp", alt: "", width: 840, height: 1046 }),
          ui.createElement("span", { class: "stay-key-text" }, [
            ui.createIcon(type.icon, "0 0 " + type.ratio),
            ui.createElement("strong", {}, [ui.createElement("span", { class: "stay-key-long", text: type.label }), ui.createElement("span", { class: "stay-key-short", "aria-hidden": "true", text: type.short || type.label })]),
            ui.createElement("small", { text: cheapest(type) === null ? Viajar.plural(Viajar.staysOf(type.id).length, "anúncio", "anúncios") : "desde " + Viajar.formatCents(cheapest(type)) })
          ])
        ])
      ]);
      keys.push({ element: key, slide: 1, isPulled: false, pull: Viajar.motion.createSpring(90, 9), swing: Viajar.motion.createSpring(26 + index * 4, 4.6), reach: .8 + (index * .41 % 1) * .5 });
      const hold = (value) => () => { keys[index].isPulled = value; };
      key.addEventListener("pointerenter", hold(true));
      key.addEventListener("pointerleave", hold(false));
    });
    rope = Viajar.journeyRope.create(ui.byId("staysRack"), keys.map((key) => key.element));
    rope.measure();
  }

  function drawRope() {
    rope.draw((lowered - 1) * 420, keys.map((key) => ({ slide: key.slide, pull: key.pull.value })));
  }

  function settle() {
    keys.forEach(function (key, index) {
      key.slide = 1;
      key.pull.value = index === current ? 1 : 0;
      key.pull.velocity = 0;
      key.element.style.setProperty("--swing", "0");
    });
    lowered = 1;
    drawRope();
  }

  function resize() {
    rope.measure();
    drawRope();
  }

  function fact(label, value) {
    return ui.createElement("li", { class: "stay-room" }, [ui.createElement("strong", { text: label }), ui.createElement("span", { text: value })]);
  }

  function fill() {
    const stay = shownStay();
    const image = ui.byId("stayImage");
    ui.byId("stayImageBefore").src = image.getAttribute("src");
    image.src = stay.image;
    image.alt = stay.alt;
    ui.byId("stayType").textContent = types[current].single;
    ui.byId("stayName").textContent = stay.name;
    ui.byId("stayPlace").textContent = stay.destinationName + ", " + stay.regionName;
    ui.byId("stayAmenities").textContent = stay.summary;
    ui.byId("stayRooms").replaceChildren(
      fact("Diária", stay.priceCents === null ? "consulte as datas" : "desde " + Viajar.formatCents(stay.priceCents)),
      fact("Avaliação", stay.ratingCount ? Viajar.formatRating(stay.rating) + " de 5, " + Viajar.plural(stay.ratingCount, "avaliação", "avaliações") : "ainda sem avaliações"),
      fact("Reservas", stay.bookingCount ? Viajar.plural(stay.bookingCount, "reserva feita", "reservas feitas") : "seja o primeiro a reservar")
    );
    ui.byId("stayPolicy").textContent = stay.available ? "Quartos, regras e política de cancelamento na página do anúncio." : "Sem vagas abertas agora. Veja outras datas no anúncio.";
    ui.byId("stayBook").href = stay.href;
    ui.byId("staySee").href = Viajar.routes.destination(stay.destination);
    ui.byId("stayFavorite").replaceChildren(Viajar.session.favoriteButton(stay, "round-button round-button-flat favorite-chip"));
    ui.byId("stayOther").hidden = Viajar.staysOf(types[current].id).length < 2;
  }

  function turn(isForward) {
    Viajar.motion.play(ui.byId("stayImage"), [
      { clipPath: isForward ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
      { clipPath: "inset(0 0 0 0)" }
    ], { duration: 560, easing: Viajar.intro.smooth });
    Viajar.motion.play(sheet, [
      { transform: "perspective(140rem) rotateX(" + (isForward ? -32 : 26) + "deg) translateY(" + (isForward ? 3 : -2) + "rem)" },
      { transform: "perspective(140rem) rotateX(4deg) translateY(-.6rem)", offset: .55 },
      { transform: "perspective(140rem) rotateX(0deg)" }
    ], { duration: 620, easing: "ease-out" });
  }

  function choose(index, isSilent) {
    if (index === current) return;
    const previous = current;
    current = index;
    keys.forEach((key, order) => key.element.setAttribute("aria-pressed", String(order === index)));
    fill();
    if (scroll.isFlat()) settle();
    if (previous < 0) return;
    turn(index > previous);
    if (isSilent) return;
    scroll.cue("journey/page", { rate: .92 + index * .04, pan: index * .24 - .48 }, 160);
    keys[index].swing.velocity += 60;
  }

  function showOther() {
    shownByType.set(current, (shownByType.get(current) || 0) + 1);
    fill();
    turn(true);
    Viajar.sound.play("journey/page", { rate: 1.08 });
  }

  function update(value, previous) {
    if (scroll.isFlat()) {
      sheet.style.translate = "";
      settle();
      return;
    }
    lowered = scroll.smooth(scroll.range(value, 0, .04));
    keys.forEach(function (key, index) {
      const mark = .012 + (keys.length - 1 - index) * .01;
      key.slide = Viajar.motion.ease.outCubic(scroll.range(value, mark, mark + .05));
      if (scroll.crossed(previous, value, mark + .032) > 0) {
        key.swing.velocity -= 110 * key.reach;
        scroll.cue("buckle", { rate: .88 + index * .07, gain: .7, pan: index * .24 - .48 }, 70);
      }
    });
    home.style.setProperty("--glow", scroll.range(value, .07, .12).toFixed(3));
    if (scroll.crossed(previous, value, .09) > 0) scroll.cue("lamp", { pan: -.3, gain: .8 }, 900);
    const enter = scroll.smooth(scroll.range(value, .03, start));
    sheet.style.translate = "0 " + ((1 - enter) * 110).toFixed(2) + "%";
    choose(Math.max(0, Math.min(types.length - 1, Math.floor(scroll.range(value, start, finish) * types.length))));
  }

  function swing(state, delta) {
    if (!item.isActive || scroll.isFlat()) return;
    keys.forEach(function (key, index) {
      key.swing.target = Viajar.motion.clamp(state.speed * -.004 * key.reach, -13, 13);
      key.element.style.setProperty("--swing", key.swing.step(delta).toFixed(3));
      key.pull.target = index === current ? 1 : key.isPulled ? .4 : 0;
      key.pull.step(delta);
    });
    drawRope();
  }

  function visit(index) {
    Viajar.sound.play("buckle", { rate: .94 + index * .05 });
    if (scroll.isFlat()) {
      choose(index, true);
      return;
    }
    scroll.goToProgress(item, start + share() * (index + .5));
  }

  function visitType(id) {
    const index = types.findIndex((type) => type.id === id);
    if (index < 0) return;
    if (scroll.isFlat()) scroll.goToScene(ui.byId("stays"));
    visit(index);
  }

  function init() {
    if (!types.length) return;
    sheet = ui.byId("staySheet");
    home = document.querySelector(".stays-home");
    buildKeys();
    choose(0, true);
    item = scroll.track(ui.byId("stays"), { mode: "pin", dwell: 360, beats: [.085].concat(types.map((type, index) => start + share() * (index + .5))), update: update });
    scroll.onFrame(swing);
    window.addEventListener("resize", resize);
    Viajar.motion.subscribe(() => requestAnimationFrame(resize));
    ui.byId("stayOther").addEventListener("click", showOther);
  }

  return { init: init, visitType: visitType };
})();
