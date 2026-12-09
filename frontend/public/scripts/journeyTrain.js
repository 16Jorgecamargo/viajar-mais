Viajar.journeyTrain = (function () {
  const scroll = Viajar.scroll;
  const paper = Viajar.paperCanvas;
  const ui = Viajar.ui;
  const art = {};
  const sources = {
    falls: "assets/images/journey/vista-falls.webp",
    mata: "assets/images/journey/vista-mata.webp",
    viaduct: "assets/images/journey/viaduct.webp",
    train: "assets/images/journey/train.webp",
    wheel: "assets/images/journey/train-wheel.webp",
    rod: "assets/images/journey/train-rod.webp",
    piston: "assets/images/journey/train-piston.webp",
    front: "assets/images/journey/train-front.webp",
    light: "assets/images/journey/train-light.webp",
    sun: "assets/images/layer-sun.webp",
    cloud: "assets/images/journey/cloud.webp",
    cloudSmall: "assets/images/layer-cloud2.webp",
    puff: "assets/images/layer-cloud3.webp",
    tree: "assets/images/layer-big.webp",
    foliage: "assets/images/foliage-left.webp",
    foliageWide: "assets/images/foliage-right.webp",
    hydrangea: "assets/images/hydrangea.webp",
    flowers: "assets/images/journey/flowers-clay.webp"
  };
  const body = {
    width: 2828, height: 368, margin: 24, size: 1180, crank: 15,
    wheels: [{ x: 2148.6, y: 309.3, radius: 65.4 }, { x: 2306.5, y: 309.3, radius: 64.8 }, { x: 2449.2, y: 310.6, radius: 59.5 }],
    rod: { x: 2134, y: 287 }, pin: { x: 2449.2, y: 310.8 }, reach: 130, piston: { x: 2449, y: 287 }, front: { x: 2412, y: 257 },
    chimney: { x: 2612, y: 2 }, lamp: { x: 2678, y: 111 }
  };
  const puffs = [];
  let item;
  let track;
  let stage;
  let outro;
  let dusk;
  let panorama = null;
  let cards = [];
  let travel = 1;
  let progress = 0;
  let distance = 0;
  let chuffAt = 0;
  let chuffIndex = 0;
  let scale = 1;
  let trainX = 0;
  let trainY = 0;

  function buildPanorama(height) {
    const density = Math.min(1.5, window.devicePixelRatio || 1);
    const pixels = Math.min(830, Math.round(height * density));
    const fallsWidth = Math.round(art.falls.width * pixels / art.falls.height);
    const mataWidth = Math.round(art.mata.width * pixels / art.mata.height);
    const overlap = Math.round(pixels * .16);
    const total = fallsWidth + mataWidth - overlap * 2;
    const canvas = paper.createCanvas(total, pixels);
    const context = canvas.getContext("2d");
    context.drawImage(art.falls, 0, 0, fallsWidth, pixels);
    const layer = paper.createCanvas(mataWidth, pixels);
    const brush = layer.getContext("2d");
    brush.translate(mataWidth, 0);
    brush.scale(-1, 1);
    brush.drawImage(art.mata, 0, 0, mataWidth, pixels);
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.globalCompositeOperation = "destination-in";
    const fade = brush.createLinearGradient(0, 0, mataWidth, 0);
    fade.addColorStop(0, "rgba(0, 0, 0, 0)");
    fade.addColorStop(overlap / mataWidth, "#000");
    fade.addColorStop(1 - overlap / mataWidth, "#000");
    fade.addColorStop(1, "rgba(0, 0, 0, 0)");
    brush.fillStyle = fade;
    brush.fillRect(0, 0, mataWidth, pixels);
    context.drawImage(layer, fallsWidth - overlap, 0);
    context.drawImage(layer, fallsWidth - overlap - total, 0);
    panorama = { canvas: canvas, width: total * height / pixels, height: height };
  }

  function build(width, height) {
    scale = Math.max(.6, Math.min(1.25, height / 941));
    if (art.falls && art.mata) buildPanorama(height * .64);
  }

  function repeat(shift, period, width, margin, paint) {
    const first = Math.floor((shift - margin) / period);
    for (let index = first; index * period - shift < width + margin; index += 1) paint(index * period - shift, index);
  }

  function drawImage(context, image, x, y, height, isFlipped) {
    const width = image.width * height / image.height;
    if (!isFlipped) {
      context.drawImage(image, x, y, width, height);
      return;
    }
    context.save();
    context.translate(x + width, y);
    context.scale(-1, 1);
    context.drawImage(image, 0, 0, width, height);
    context.restore();
  }

  function drawPair(context, image, x, y, height, isCutLeft) {
    const width = image.width * height / image.height;
    drawImage(context, image, x, y, height, isCutLeft);
    drawImage(context, image, x + width - 1, y, height, !isCutLeft);
  }

  function drawSky(context, width, height, shift, seconds) {
    if (art.sun) {
      const size = Math.min(width, height) * .3;
      context.drawImage(art.sun, width * scroll.mix(.74, .52, progress) - size / 2, height * scroll.mix(.12, .34, scroll.smooth(progress)) - size / 2 + height * .04, size, size);
    }
    if (!art.cloud || !art.cloudSmall) return;
    for (let index = 0; index < 5; index += 1) {
      const image = index % 2 ? art.cloudSmall : art.cloud;
      const tall = (index % 2 ? 58 : 92) * scale * (.8 + (index * .29 % 1) * .4);
      const loop = width + 700 * scale;
      const x = ((index * 431 + seconds * (5 + index * 1.4) - shift * .05) % loop + loop) % loop - 350 * scale;
      drawImage(context, image, x, height * (.11 + (index * .37 % 1) * .2), tall);
    }
  }

  function drawTrees(context, width, deck, shift) {
    if (!art.tree) return;
    repeat(shift * .42 - 1560 * scale, 1240 * scale, width, 700 * scale, function (x, index) {
      const tall = (index % 2 ? 380 : 460) * scale;
      drawImage(context, art.tree, x, deck - tall + 46 * scale, tall, index % 2 === 0);
    });
  }

  function drawViaduct(context, width, height, deck, shift) {
    if (!art.viaduct) return;
    const tall = Math.max(230 * scale, height - deck + 4);
    const wide = 270 * scale;
    repeat(shift, wide, width, wide, (x) => context.drawImage(art.viaduct, x, deck, wide + 1, Math.max(tall, wide * art.viaduct.height / art.viaduct.width)));
  }

  function drawFront(context, width, height, shift) {
    if (!art.foliage || !art.foliageWide || !art.hydrangea || !art.flowers) return;
    const period = 2300 * scale;
    repeat(shift * 1.3 + 900 * scale, period, width, 1200 * scale, function (x) {
      drawPair(context, art.foliageWide, x - 60 * scale, height - 186 * scale, 200 * scale, false);
      drawImage(context, art.hydrangea, x + 70 * scale, height - 112 * scale, 136 * scale);
      drawImage(context, art.flowers, x + 560 * scale, height - 124 * scale, 150 * scale);
      drawPair(context, art.foliage, x + 1180 * scale, height - 170 * scale, 186 * scale, true);
      drawImage(context, art.hydrangea, x + 1720 * scale, height - 100 * scale, 124 * scale);
    });
  }

  function drawPuffs(context, delta, speed) {
    for (let index = puffs.length - 1; index >= 0; index -= 1) {
      const puff = puffs[index];
      puff.age += delta;
      if (puff.age > puff.life) {
        puffs.splice(index, 1);
        continue;
      }
      const t = puff.age / puff.life;
      puff.x -= (40 + speed * .16) * delta;
      puff.y -= 46 * delta * (1 - t * .5);
      const tall = puff.size * (.7 + t * 1.9);
      context.globalAlpha = Math.min(1, t * 6) * (1 - t) * .96;
      if (art.puff) drawImage(context, art.puff, puff.x - tall * 1.16, puff.y - tall / 2, tall, puff.isFlipped);
    }
    context.globalAlpha = 1;
  }

  function drawEngine(context, spin) {
    const sway = { x: Math.cos(spin) * body.crank, y: Math.sin(spin) * body.crank };
    body.wheels.forEach(function (wheel) {
      context.save();
      context.translate(wheel.x, wheel.y);
      context.rotate(spin);
      context.drawImage(art.wheel, -wheel.radius, -wheel.radius, wheel.radius * 2, wheel.radius * 2);
      context.restore();
    });
    context.save();
    context.translate(body.pin.x + sway.x, body.pin.y + sway.y);
    context.rotate(Math.atan2(-sway.y, body.reach));
    context.drawImage(art.piston, body.piston.x - body.pin.x, body.piston.y - body.pin.y);
    context.restore();
    context.drawImage(art.rod, body.rod.x + sway.x, body.rod.y + sway.y);
    context.drawImage(art.front, body.front.x, body.front.y);
  }

  function drawTrain(context, width, deck, shift, seconds, speed) {
    const unit = body.size * scale / body.width;
    const trainWidth = body.width * unit;
    const bob = Math.sin(shift * .05) * .7 + Math.sin(seconds * 9) * Math.min(.8, speed * .001);
    const enter = scroll.smooth(scroll.range(progress, 0, .2));
    const leave = scroll.smooth(scroll.range(progress, .84, 1));
    trainX = scroll.mix(width * .16, width * .8, enter) + leave * (width * .2 + trainWidth * .86) - trainWidth;
    trainY = deck + 12 * scale - body.height * unit + bob;
    if (!art.train || !art.wheel || !art.rod || !art.piston || !art.front) return;
    context.save();
    context.translate(trainX, trainY);
    context.scale(unit, unit);
    context.drawImage(art.train, -body.margin, -body.margin);
    drawEngine(context, (shift + trainX) / (body.wheels[0].radius * unit));
    context.restore();
  }

  function drawBeam(context) {
    const glow = scroll.smooth(scroll.range(progress, .7, .88));
    if (!glow) return;
    const unit = body.size * scale / body.width;
    const x = trainX + body.lamp.x * unit;
    const y = trainY + body.lamp.y * unit;
    if (art.light) {
      context.save();
      context.globalAlpha = glow;
      context.drawImage(art.light, trainX, trainY, body.width * unit, body.height * unit);
      context.restore();
    }
    const beam = context.createRadialGradient(x, y, 2, x, y, 190 * scale);
    beam.addColorStop(0, "rgba(255, 238, 170, " + (.75 * glow).toFixed(3) + ")");
    beam.addColorStop(1, "rgba(255, 220, 120, 0)");
    context.save();
    context.globalCompositeOperation = "screen";
    context.fillStyle = beam;
    context.beginPath();
    context.arc(x, y, 190 * scale, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawNight(context, width, height) {
    const warm = scroll.smooth(scroll.range(progress, .3, .7)) * (1 - scroll.smooth(scroll.range(progress, .84, .92)));
    const dark = scroll.smooth(scroll.range(progress, .72, .9));
    const depth = scroll.range(dark, .35, 1);
    const tone = [[66, 24, 34], [4, 28, 34]].reduce((from, to) => from.map((value, index) => Math.round(scroll.mix(value, to[index], depth)))).join(", ");
    context.save();
    context.globalCompositeOperation = "source-atop";
    if (warm > 0) {
      context.fillStyle = "rgba(236, 110, 24, " + (warm * .2).toFixed(3) + ")";
      context.fillRect(0, 0, width, height);
    }
    if (dark > 0) {
      context.fillStyle = "rgba(" + tone + ", " + (dark * .66).toFixed(3) + ")";
      context.fillRect(0, 0, width, height);
    }
    context.restore();
    dusk.style.opacity = warm.toFixed(3);
    dusk.parentElement.style.setProperty("--night", dark.toFixed(3));
    dusk.parentElement.style.setProperty("--night-tone", tone);
  }

  function draw(context, width, height, seconds, delta) {
    const shift = ride(progress) * travel;
    const speed = Math.abs(scroll.state.speed);
    const deck = height - 214 * scale;
    drawSky(context, width, height, shift, seconds);
    if (panorama) repeat(shift * .22 + panorama.width * .25, panorama.width, width, panorama.width, (x) => context.drawImage(panorama.canvas, x, deck + 64 * scale - panorama.height, panorama.width + 1, panorama.height));
    drawTrees(context, width, deck, shift);
    drawViaduct(context, width, height, deck, shift);
    drawTrain(context, width, deck, shift, seconds, speed);
    drawPuffs(context, delta, speed);
    drawFront(context, width, height, shift);
    drawNight(context, width, height);
    drawBeam(context);
  }

  function emit() {
    const unit = body.size * scale / body.width;
    puffs.push({ x: trainX + body.chimney.x * unit, y: trainY + body.chimney.y * unit, size: 22 * scale + Math.random() * 12, isFlipped: Math.random() > .5, age: 0, life: 1.6 + Math.random() * .8 });
    if (puffs.length > 46) puffs.shift();
  }

  function chuff() {
    chuffIndex = chuffIndex % 4 + 1;
    const rate = .86 + Math.min(.34, Math.abs(scroll.state.speed) / 9000);
    scroll.cue("journey/chuff-" + chuffIndex, { rate: rate, gain: .95, pan: stage.width ? (trainX / stage.width - .3) * .7 : 0 }, 90);
    emit();
    emit();
  }

  function viewWidth() {
    return Math.max(1, track.parentElement.clientWidth);
  }

  function ride(value) {
    return scroll.range(value, .035, .97);
  }

  function layout(position) {
    const value = ride(position);
    if (scroll.isFlat()) {
      track.style.transform = "";
      return;
    }
    travel = Math.max(1, track.scrollWidth - viewWidth());
    track.style.transform = `translate3d(${(-value * travel).toFixed(2)}px, 0, 0)`;
    cards.forEach(function (card) {
      const middle = card.left + card.width / 2 - value * travel;
      card.element.style.setProperty("--view", ((middle / viewWidth()) * 2 - 1).toFixed(3));
    });
  }

  function update(value, previous) {
    progress = scroll.isFlat() ? .34 : value;
    layout(value);
    if (scroll.isFlat()) {
      stage.request();
      return;
    }
    distance += Math.abs(ride(value) - ride(previous)) * travel;
    if (distance - chuffAt > 190) {
      chuffAt = distance;
      if (item.isActive && value > .01 && value < .985) chuff();
    }
    outro.style.opacity = scroll.smooth(scroll.range(value, .905, .945)).toFixed(3);
    if (scroll.crossed(previous, value, .05) > 0) scroll.cue("journey/horn", { pan: -.4 }, 6000);
    if (scroll.crossed(previous, value, .86) > 0) scroll.cue("journey/horn", { rate: .92, pan: .35 }, 6000);
  }

  function swingCards(state, delta) {
    if (!item.isActive || scroll.isFlat()) return;
    cards.forEach(function (card) {
      card.swing.target = Math.max(-2.6, Math.min(2.6, -state.speed * .0011)) * card.reach;
      card.element.style.setProperty("--swing", card.swing.step(delta).toFixed(3));
    });
  }

  function buildCards() {
    Viajar.experiences.forEach(function (experience) {
      const link = ui.createElement("a", { class: "clay-button clay-button-small", href: experience.href }, [ui.createElement("span", { text: "Ver sessões" })]);
      link.setAttribute("aria-label", "Ver sessões: " + experience.name);
      const facts = [experience.categoryName, experience.ratingCount ? "nota " + Viajar.formatRating(experience.rating) : "", experience.destinationName].filter(Boolean).join(" · ");
      const element = ui.createElement("li", { class: "serra-card" }, [ui.createElement("div", { class: "serra-card-body" }, [
        ui.createElement("div", { class: "serra-card-media" }, [ui.createElement("img", { src: experience.image, alt: experience.alt, width: 760, height: 360, loading: "lazy" }), ui.createElement("span", { class: "serra-card-region", text: experience.regionName }), Viajar.session.favoriteButton(experience, "favorite-button serra-card-favorite")]),
        ui.createElement("h3", {}, [ui.createElement("a", { class: "serra-card-link", href: experience.href, text: experience.name })]),
        ui.createElement("p", { text: experience.summary }),
        ui.createElement("p", { class: "serra-card-facts", text: facts }),
        ui.createElement("div", { class: "serra-card-foot" }, [ui.createElement("strong", { text: experience.priceCents === null ? "Consulte" : Viajar.formatCents(experience.priceCents) }), link])
      ])]);
      ui.byId("serraCards").append(element);
      cards.push({ element: element, swing: Viajar.motion.createSpring(22 + cards.length * 5, 5), reach: .7 + (cards.length * .37 % 1) * .6, left: 0, width: 0 });
    });
  }

  function measureCards() {
    cards.forEach(function (card) {
      card.left = card.element.offsetLeft;
      card.width = card.element.offsetWidth;
    });
  }

  function stations() {
    const view = viewWidth();
    const length = Math.max(1, track.scrollWidth - view);
    const centers = cards.map((card) => card.element.offsetLeft + card.element.offsetWidth / 2);
    const group = view > 1180 ? 2 : 1;
    const middles = [];
    for (let index = 0; index < centers.length; index += group) {
      const part = centers.slice(index, index + group);
      middles.push(part.reduce((sum, value) => sum + value, 0) / part.length);
    }
    const marks = middles.map((middle) => scroll.mix(.035, .97, scroll.clamp((middle - view / 2) / length)));
    return [.02].concat(marks, [.992]);
  }

  function brake() {
    cards.forEach(function (card) {
      card.swing.velocity += 26 * card.reach;
    });
    for (let count = 0; count < 5; count += 1) emit();
    stage.request();
    scroll.cue("journey/chuff-1", { gain: .8, rate: .84 }, 500);
  }

  function focusCard(event) {
    if (scroll.isFlat() || !event.target.matches(":focus-visible")) return;
    ui.byId("serraStage").scrollLeft = 0;
    track.parentElement.scrollLeft = 0;
    const card = event.target.closest(".serra-card");
    if (!card) return;
    const goal = scroll.clamp((card.offsetLeft + card.offsetWidth / 2 - viewWidth() / 2) / travel);
    scroll.goToProgress(item, scroll.mix(.035, .97, goal));
  }

  function init() {
    track = ui.byId("serraTrack");
    outro = track.querySelector(".serra-outro");
    ui.byId("serraLead").textContent = "O trem passa por " + Viajar.plural(Viajar.experiences.length, "passeio", "passeios") + ", da Serra do Mar ao rio Iguaçu. O preço é por participante, e cada sessão tem vagas de verdade.";
    buildCards();
    stage = paper.createStage(ui.byId("serraCanvas"), { build: build, draw: draw });
    dusk = ui.byId("serraDusk");
    Object.keys(sources).forEach(function (name) {
      paper.loadImage(sources[name]).then(function (image) {
        art[name] = image;
        stage.redraw();
      });
    });
    item = scroll.track(ui.byId("serra"), { mode: "pin", flatValue: .34, dwell: 380, beats: stations, onArrive: brake, update: update });
    scroll.onFrame(swingCards);
    track.addEventListener("focusin", focusCard);
    measureCards();
    window.addEventListener("resize", measureCards);
    window.addEventListener("load", measureCards);
  }

  return { init: init };
})();
