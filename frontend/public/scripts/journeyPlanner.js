Viajar.journeyPlanner = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const spring = Viajar.motion.createSpring(26, 3.4);
  const polaroids = [
    { selector: ".polaroid-a", at: .24, side: -1, from: -17, rest: -9, rate: .94 },
    { selector: ".polaroid-b", at: .36, side: 1, from: 14, rest: 5, rate: 1 },
    { selector: ".polaroid-c", at: .48, side: 1, from: 20, rest: 11, rate: 1.06 }
  ];
  const narrowQuery = window.matchMedia("(max-width: 1180px)");
  const routeMarks = [.5, .64, .78];
  let item;
  let book;
  let route;
  let routeLength = 1;
  let pins = [];
  let ridges = [];
  let steps = [];
  let compassAngle = 0;

  const checks = [
    { label: "Entre na sua conta", detail: "Roteiros, favoritos e reservas ficam guardados nela.", test: () => Boolean(Viajar.session.user()) },
    { label: "Favorite hospedagens e passeios", detail: "Toque no coração de um anúncio.", test: () => Viajar.session.favoriteCount() > 0 },
    { label: "Monte o roteiro por dias", detail: "Destino, período e cada item na ordem da viagem." },
    { label: "Reserve quando decidir", detail: "Planejar não reserva vaga: a reserva acontece no anúncio." }
  ];

  function syncSteps() {
    steps.forEach(function (step) {
      const isDone = Boolean(step.check.test && step.check.test());
      const wasDone = step.element.classList.contains("is-done");
      step.element.classList.toggle("is-done", isDone);
      step.status.textContent = isDone ? ", feito" : ", a fazer";
      if (isDone && !wasDone && step.isReady && item.isActive) Viajar.sound.play("journey/pencil", { gain: .7, delay: .5 });
      step.isReady = true;
    });
  }

  function buildSteps() {
    steps = checks.map(function (check) {
      const status = ui.createElement("span", { class: "visually-hidden" });
      const label = ui.createElement("span", {}, [ui.createElement("strong", { text: check.label }), status, ui.createElement("small", { text: check.detail })]);
      const mark = ui.createElement("span", { class: "planner-mark", "aria-hidden": "true" });
      mark.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4.500 12.500l5 5.500l10-12"/></svg>';
      const element = ui.createElement("li", { class: "planner-step" }, [mark, label]);
      ui.byId("plannerList").append(element);
      return { check: check, element: element, status: status, isReady: false };
    });
  }

  function drawRoute(amount) {
    const dash = [];
    let total = 0;
    const shown = routeLength * amount;
    while (total < shown) {
      const part = Math.min(15, shown - total);
      dash.push(part.toFixed(1), "12");
      total += 27;
    }
    route.style.strokeDasharray = dash.length ? dash.join(" ") + " 0 " + routeLength : "0 " + routeLength;
    route.style.opacity = amount > 0 ? "1" : "0";
  }

  function update(progress, previous) {
    const isFlat = scroll.isFlat();
    const settle = isFlat ? 1 : scroll.smooth(scroll.range(progress, -.16, .18));
    const isNarrow = narrowQuery.matches;
    const drift = isFlat ? 0 : (progress - .5) * -4;
    book.style.transform = `translate3d(0, ${((1 - settle) * 96 + drift).toFixed(2)}vh, 0) rotate(${((1 - settle) * 7).toFixed(2)}deg)`;
    polaroids.forEach(function (photo) {
      const enter = isFlat ? 1 : scroll.range(progress, photo.at - .14, photo.at + .06);
      const eased = 1 - Math.pow(1 - enter, 3);
      const left = 1 - eased;
      const side = isNarrow ? photo.side * 100 * left : 0;
      const fall = isNarrow ? 0 : -125 * left + drift * 2.4;
      photo.element.style.transform = `translate3d(${side.toFixed(2)}vw, ${fall.toFixed(2)}vh, 0) rotate(${(photo.rest + photo.from * left).toFixed(2)}deg)`;
      if (scroll.crossed(previous, progress, photo.at) > 0) scroll.cue("journey/shutter", { rate: photo.rate, gain: .8 }, 120);
    });
    const drawn = isFlat ? 1 : scroll.smooth(scroll.range(progress, .46, .84));
    drawRoute(drawn);
    if (drawn > 0 && drawn < 1 && Math.abs(progress - previous) > .0006) scroll.cue("journey/pencil", { gain: .75, rate: 1 + drawn * .1 }, 1300);
    pins.forEach(function (pin, index) {
      const amount = isFlat ? 1 : scroll.range(progress, routeMarks[index] - .02, routeMarks[index] + .05);
      const size = amount <= 0 ? 0 : Viajar.motion.ease.outBack(amount);
      pin.style.scale = size.toFixed(3);
      if (scroll.crossed(previous, progress, routeMarks[index]) > 0) scroll.cue("journey/pin", { rate: 1 + index * .06, gain: .8 }, 60);
    });
    if (scroll.crossed(previous, progress, .08) !== 0) scroll.cue("journey/page", { rate: .86 }, 700);
    ridges.forEach(function (ridge, index) {
      ridge.style.translate = isFlat ? "" : `${((index ? -1 : 1) * (progress - .5) * 3).toFixed(2)}vw ${((1 - settle) * (index ? 12 : 7)).toFixed(2)}vh`;
    });
    ui.byId("plannerCompass").style.transform = isFlat ? "" : `translate3d(${((1 - scroll.smooth(scroll.range(progress, .16, .42))) * 64).toFixed(2)}vw, ${(drift * 1.4).toFixed(2)}vh, 0) rotate(${((1 - scroll.smooth(scroll.range(progress, .16, .42))) * 40).toFixed(1)}deg)`;
    const nextAngle = progress * 520;
    if (Math.floor(nextAngle / 45) !== Math.floor(compassAngle / 45) && progress > .25 && progress < .99) scroll.cue("journey/tick", { gain: .7 }, 70);
    compassAngle = nextAngle;
    spring.target = nextAngle;
  }

  function turnNeedle(state, delta) {
    if (!item.isActive || scroll.isFlat()) return;
    ui.byId("plannerNeedle").style.rotate = spring.step(delta).toFixed(2) + "deg";
  }

  function init() {
    book = ui.byId("plannerBook");
    route = ui.byId("plannerRoute");
    routeLength = route.getTotalLength();
    pins = Array.from(book.querySelectorAll(".book-pin"));
    ridges = Array.from(document.querySelectorAll(".planner-ridge"));
    polaroids.forEach(function (photo) {
      photo.element = document.querySelector(photo.selector);
    });
    buildSteps();
    item = scroll.track(ui.byId("planner"), { mode: "pin", dwell: 360, beats: [.2, .56, .9], update: update });
    syncSteps();
    scroll.onFrame(turnNeedle);
    Viajar.session.subscribe(syncSteps);
  }

  return { init: init };
})();
