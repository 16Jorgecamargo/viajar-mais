Viajar.journeySuggestions = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const motion = Viajar.motion;
  const narrowQuery = window.matchMedia("(max-width: 1180px)");
  let interests = [];
  let chosen = [];
  let cards = [];
  let chips = [];
  let token = 0;

  function services() {
    return Viajar.stays.concat(Viajar.experiences);
  }

  function byQuality(first, second) {
    return second.rating - first.rating || second.ratingCount - first.ratingCount || second.bookingCount - first.bookingCount;
  }

  function spreadByRegion(list) {
    const taken = new Set();
    const spread = list.filter(function (service) {
      if (taken.has(service.region)) return false;
      taken.add(service.region);
      return true;
    });
    return spread.concat(list.filter((service) => !spread.includes(service)));
  }

  function reasonFor(service) {
    const kind = service.target === "experience" ? "Experiência" : "Hospedagem";
    const rating = service.ratingCount ? ", nota " + Viajar.formatRating(service.rating) : "";
    return kind + " de " + service.categoryName.toLowerCase() + " em " + service.destinationName + rating + ".";
  }

  function pick() {
    const pool = chosen.length ? services().filter((service) => chosen.includes(service.target + ":" + service.category)) : services();
    const stays = spreadByRegion(pool.filter((service) => service.target === "accommodation").sort(byQuality));
    const outings = spreadByRegion(pool.filter((service) => service.target === "experience").sort(byQuality));
    const mixed = [];
    while (mixed.length < 4 && (stays.length || outings.length)) {
      if (outings.length) mixed.push(outings.shift());
      if (mixed.length < 4 && stays.length) mixed.push(stays.shift());
    }
    return mixed.map((service) => ({ service: service, reason: reasonFor(service) }));
  }

  function fillCard(card, choice) {
    card.element.hidden = !choice;
    if (!choice) return;
    card.choice = choice;
    card.image.src = choice.service.image;
    card.title.textContent = choice.service.name;
    card.place.textContent = choice.service.destinationName + ", " + choice.service.regionName;
    card.reason.textContent = choice.reason;
    card.button.href = choice.service.href;
    card.more.textContent = choice.service.target === "experience" ? "Ver a experiência" : "Ver a hospedagem";
  }

  function buildCards() {
    for (let index = 0; index < 4; index += 1) {
      const image = ui.createElement("img", { src: "assets/images/journey/photo-falls.webp", alt: "", width: 704, height: 332, loading: "lazy" });
      const title = ui.createElement("span", { class: "suggestion-title" });
      const place = ui.createElement("span", { class: "suggestion-place" });
      const reason = ui.createElement("span", { class: "suggestion-reason" });
      const more = ui.createElement("span", { class: "suggestion-more" });
      const button = ui.createElement("a", { class: "suggestion-card", href: "#suggestions" }, [
        ui.createElement("span", { class: "suggestion-media" }, [image]), title, place, reason, more
      ]);
      const element = ui.createElement("li", { class: "suggestion" }, [button]);
      ui.byId("suggestionsList").append(element);
      cards.push({ element: element, button: button, image: image, title: title, place: place, reason: reason, more: more, choice: null });
    }
  }

  function buildChips() {
    const seen = new Set();
    interests = services().filter(function (service) {
      const key = service.target + ":" + service.category;
      if (!service.category || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map((service) => ({ id: service.target + ":" + service.category, label: service.target === "experience" ? service.categoryName : "Dormir em " + service.categoryName.toLowerCase(), isStay: service.target === "accommodation" }))
      .sort((first, second) => Number(first.isStay) - Number(second.isStay));
    interests.forEach(function (interest) {
      const chip = ui.createElement("button", { class: "taste", type: "button", "aria-pressed": "false", text: interest.label, onClick: () => toggle(interest.id) });
      ui.byId("tasteList").append(chip);
      chips.push({ id: interest.id, element: chip });
    });
  }

  function syncChips() {
    chips.forEach((chip) => chip.element.setAttribute("aria-pressed", String(chosen.includes(chip.id))));
    ui.byId("tasteClear").hidden = !chosen.length;
  }

  function render() {
    const choices = pick();
    cards.forEach((card, index) => fillCard(card, choices[index]));
    ui.byId("suggestionsStatus").textContent = choices.length ? "Sugestões: " + choices.map((choice) => choice.service.name).join(", ") + "." : "Nada publicado combina com essas escolhas ainda.";
    ui.byId("suggestionsEmpty").hidden = choices.length > 0;
  }

  function shuffle() {
    token += 1;
    const mine = token;
    if (!motion.isEnabled()) {
      render();
      return;
    }
    const middle = ui.byId("suggestionsList").getBoundingClientRect();
    cards.forEach(function (card, index) {
      const rect = card.element.getBoundingClientRect();
      const x = middle.left + middle.width / 2 - rect.left - rect.width / 2;
      const y = narrowQuery.matches ? middle.top + middle.height / 2 - rect.top - rect.height / 2 : 0;
      const turn = (index - 1.5) * 5;
      motion.play(card.button, [
        { transform: "none" },
        { transform: `translate(${x.toFixed(1)}px, ${(y + 12).toFixed(1)}px) rotate(${turn}deg) scale(.94)`, offset: .42 },
        { transform: `translate(${x.toFixed(1)}px, ${(y + 12).toFixed(1)}px) rotate(${turn * -1.4}deg) scale(.94)`, offset: .52 },
        { transform: "translate(0, -1.2rem) rotate(0deg) scale(1.02)", offset: .86 },
        { transform: "none" }
      ], { duration: 780, delay: index * 46, easing: "cubic-bezier(.4, .1, .2, 1)" });
      if (Viajar.sound) Viajar.sound.play("flick", { rate: .9 + index * .08, gain: .7, delay: .42 + index * .07, pan: index * .3 - .45 });
    });
    setTimeout(function () {
      if (mine === token) render();
    }, 390);
  }

  function toggle(id) {
    chosen = chosen.includes(id) ? chosen.filter((entry) => entry !== id) : chosen.concat(id);
    Viajar.sound.play("tap");
    syncChips();
    shuffle();
  }

  function clear() {
    chosen = [];
    Viajar.sound.play("flick");
    syncChips();
    shuffle();
    chips[0].element.focus();
  }

  function deal(value, previous) {
    cards.forEach(function (card, index) {
      const amount = motion.ease.outCubic(scroll.range(value, .02 + index * .1, .3 + index * .1));
      const left = 1 - amount;
      const arc = Math.sin(amount * Math.PI);
      const nod = Math.sin(scroll.range(value, .66 + index * .07, .86 + index * .045) * Math.PI);
      const toward = (1.5 - index) * 103;
      card.element.style.zIndex = left > .4 ? String(8 - index) : String(1 + Math.round(nod * 4));
      card.element.style.transform = `translate3d(${(toward * left).toFixed(2)}%, ${(left * (14 + index * 2) - arc * 7 - nod * 7).toFixed(2)}%, 0) rotate(${((index - 1.5) * 7 * left + arc * (index - 1.5) * 8 - nod * 2.4).toFixed(2)}deg) scale(${(1 + arc * .07 + nod * .05).toFixed(3)})`;
      if (scroll.crossed(previous, value, .1 + index * .1) > 0) scroll.cue("flick", { rate: .9 + index * .07, gain: .85, pan: index * .3 - .45 }, 90);
      if (scroll.crossed(previous, value, .72 + index * .07) > 0) scroll.cue("journey/sheet", { rate: 1 + index * .05, gain: .55, pan: index * .3 - .45 }, 90);
    });
  }

  function spread(value, previous, item) {
    if (item.isHeld) {
      deal(value, previous);
      return;
    }
    const isFlat = scroll.isFlat();
    const isNarrow = narrowQuery.matches;
    cards.forEach(function (card, index) {
      const style = card.element.style;
      style.zIndex = "";
      if (isFlat) {
        style.transform = "";
        return;
      }
      if (isNarrow) {
        const amount = scroll.smooth(scroll.range(value, .06 + index * .05, .28 + index * .07));
        style.transform = `translate3d(${((1 - amount) * (index % 2 ? 60 : -60)).toFixed(2)}vw, 0, 0) rotate(${((1 - amount) * (index % 2 ? 22 : -22)).toFixed(2)}deg)`;
        if (scroll.crossed(previous, value, .16 + index * .06) > 0) scroll.cue("journey/sheet", { gain: .7, pan: index % 2 ? .4 : -.4 }, 200);
        return;
      }
      const left = 1 - motion.ease.outCubic(scroll.range(value, .14, .46));
      style.transform = `translate3d(${((1.5 - index) * 103 * left).toFixed(2)}%, ${(left * 34 + Math.abs(1.5 - index) * left * 6).toFixed(2)}%, 0) rotate(${((index - 1.5) * 9 * left).toFixed(2)}deg)`;
      if (scroll.crossed(previous, value, .2 + index * .06) !== 0) scroll.cue("flick", { rate: .9 + index * .07, gain: .8, pan: index * .3 - .45 }, 90);
    });
  }

  function init() {
    if (!services().length) return;
    buildCards();
    buildChips();
    syncChips();
    render();
    ui.byId("tasteClear").addEventListener("click", clear);
    scroll.track(ui.byId("suggestions"), { mode: "hold", wrap: ui.byId("suggestionsHold"), flatValue: 1, dwell: 360, beats: [.62, 1], update: spread });
  }

  return { init: init };
})();
