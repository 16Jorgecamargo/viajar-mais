Viajar.journeyLoyalty = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const rules = Viajar.loyaltyRules;
  const stepCents = 200000;
  const perTrip = stepCents / rules.centsPerPoint;
  const rewards = rules.tiers.map((tier, index) => ({ title: tier.label, text: tier.text, points: index ? tier.points : 60, label: index ? tier.points.toLocaleString("pt-BR") + " pinhões" : "Primeira viagem" }));
  let item;
  let trips = null;
  let shownPoints = -1;
  let trees = [];

  function buildTrees() {
    rewards.forEach(function (reward, index) {
      const tree = ui.createElement("div", { class: "loyalty-plot" }, [
        ui.createElement("img", { class: "loyalty-seed", src: "assets/images/seed-front.webp", alt: "" }),
        ui.createElement("img", { class: "loyalty-tree", src: "assets/images/layer-big.webp", alt: "", width: 944, height: 560 }),
        ui.createElement("div", { class: "loyalty-sign" }, [
          ui.createElement("strong", { text: reward.title }),
          ui.createElement("span", { text: reward.text }),
          ui.createElement("small", { text: reward.label })
        ])
      ]);
      tree.style.setProperty("--slot", index);
      ui.byId("loyaltyPlots").append(tree);
      trees.push({ element: tree, seed: tree.querySelector(".loyalty-seed"), crown: tree.querySelector(".loyalty-tree"), sign: tree.querySelector(".loyalty-sign"), isReached: false, reward: reward });
    });
  }

  function paint(points, isQuiet) {
    const rounded = Math.round(points);
    if (rounded !== shownPoints) {
      const isUp = rounded > shownPoints;
      if (!isQuiet && Math.floor(rounded / 15) !== Math.floor(shownPoints / 15)) scroll.cue("journey/tick", { gain: .5, rate: isUp ? 1.05 : .9 }, 70);
      shownPoints = rounded;
      ui.byId("loyaltyPoints").textContent = rounded.toLocaleString("pt-BR");
    }
    trees.forEach(function (tree, index) {
      const before = index ? rewards[index - 1].points : 0;
      const span = scroll.range(points, before + (index ? 8 : 4), tree.reward.points);
      const fall = scroll.range(span, 0, .42);
      const grow = scroll.range(span, .46, 1);
      const height = fall < 1 ? (1 - fall * fall) * -46 : 0;
      const sink = scroll.range(span, .42, .56);
      tree.seed.style.transform = `translate3d(-50%, ${(height + sink * 5).toFixed(2)}rem, 0) rotate(${(fall * 520 - 20).toFixed(1)}deg)`;
      tree.seed.style.opacity = fall <= 0 ? "0" : String((1 - sink).toFixed(2));
      const size = grow <= 0 ? 0 : grow >= 1 ? 1 : Viajar.motion.ease.outBack(grow);
      tree.crown.style.transform = `translate3d(-50%, 0, 0) scale(${size.toFixed(3)})`;
      const isReached = points >= tree.reward.points;
      tree.element.classList.toggle("is-reached", isReached);
      if (isReached !== tree.isReached) {
        tree.isReached = isReached;
        if (isReached && !isQuiet) scroll.cue("journey/leaves", { gain: .9, rate: .9 + index * .08, pan: index * .5 - .5 }, 200);
      }
      if (!isQuiet && fall >= 1 && !tree.hasLanded) scroll.cue("journey/plop", { gain: .8, rate: .86 + index * .1, pan: index * .5 - .5 }, 120);
      tree.hasLanded = fall >= 1;
    });
    const next = rewards.find((reward) => reward.points > rounded);
    ui.byId("loyaltyNext").textContent = next ? "Faltam " + (next.points - rounded).toLocaleString("pt-BR") + " pinhões para o nível " + next.title + "." : "Nível " + rewards[rewards.length - 1].title + " alcançado.";
  }

  function update(value) {
    if (scroll.isFlat()) {
      const count = trips === null ? Number(ui.byId("loyaltyRange").max) : trips;
      ui.byId("loyaltyRange").value = String(count);
      syncLabel();
      paint(count * perTrip, true);
      return;
    }
    const drawn = scroll.range(value, .12, .9) * perTrip * Number(ui.byId("loyaltyRange").max);
    if (trips !== null) return;
    ui.byId("loyaltyRange").value = String(Math.round(drawn / perTrip));
    syncLabel();
    paint(drawn);
  }

  function syncLabel() {
    const range = ui.byId("loyaltyRange");
    const count = Number(range.value);
    range.style.setProperty("--fill", count / Number(range.max) * 100 + "%");
    ui.byId("loyaltyTrips").textContent = Viajar.formatCents(count * stepCents) + " em reservas concluídas";
    range.setAttribute("aria-valuetext", ui.byId("loyaltyTrips").textContent + ", " + count * perTrip + " pinhões");
  }

  function drag() {
    const from = Math.max(0, shownPoints);
    trips = Number(ui.byId("loyaltyRange").value);
    const goal = trips * perTrip;
    syncLabel();
    Viajar.sound.play("journey/tick", { rate: .9 + trips * .06 });
    if (!Viajar.motion.isEnabled()) {
      paint(goal, true);
      return;
    }
    const began = performance.now();
    const token = {};
    drag.token = token;
    function step(now) {
      if (drag.token !== token) return;
      const amount = scroll.clamp((now - began) / 900);
      paint(scroll.mix(from, goal, scroll.smooth(amount)));
      if (amount < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function release() {
    if (item.isActive) return;
    trips = null;
  }

  function showMine(user) {
    const mine = ui.byId("loyaltyMine");
    const owner = user ? user.id : null;
    if (owner === showMine.owner) return;
    showMine.owner = owner;
    if (!user || !user.roles.includes("tourist")) {
      mine.hidden = true;
      return;
    }
    Viajar.session.request("/loyalty/account").then((response) => response.ok ? response.json() : null).then(function (account) {
      if (!account) return;
      const tier = rules.tiers.find((entry) => entry.id === account.tier);
      mine.textContent = "Você tem " + Viajar.plural(account.balance, "pinhão", "pinhões") + (tier ? ", nível " + tier.label : "") + ".";
      mine.hidden = false;
    }).catch(() => undefined);
  }

  function init() {
    Viajar.session.subscribe(showMine);
    buildTrees();
    ui.byId("loyaltyRange").addEventListener("input", drag);
    item = scroll.track(ui.byId("loyalty"), { mode: "pin", dwell: 380, beats: [.06, .32, .6, 1], update: update, toggle: release });
    syncLabel();
    paint(0, true);
  }

  return { init: init };
})();
