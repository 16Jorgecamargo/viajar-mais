Viajar.journeyBooking = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const steps = [
    { id: "choice", at: .1, label: "Escolha", detail: "Datas, quarto ou sessão e quantas pessoas, no anúncio.", notice: null },
    { id: "pending", at: .32, label: "Aguardando pagamento", detail: "A vaga fica separada, ainda não confirmada.", notice: "Pedido criado. Aguardando pagamento." },
    { id: "confirmed", at: .54, label: "Confirmada", detail: "Pagamento simulado aprovado e comprovante emitido.", notice: "Reserva confirmada. O comprovante está em Minhas reservas." },
    { id: "done", at: .78, label: "Concluída", detail: "Libera a avaliação e os pinhões.", notice: "Viagem concluída. Que tal avaliar?" }
  ];
  const smallQuery = window.matchMedia("(max-width: 1180px)");
  let item;
  let ticket;
  let stub;
  let stamp;
  let current = -1;

  function pickStay() {
    return Viajar.stays.find((candidate) => candidate.available && candidate.priceCents !== null) || Viajar.stays[0] || null;
  }

  function pickExperience(stay) {
    const near = stay ? Viajar.experiences.find((candidate) => candidate.region === stay.region && candidate.available) : null;
    return near || Viajar.experiences.find((candidate) => candidate.available) || Viajar.experiences[0] || null;
  }

  function fillRow(prefix, service, unit) {
    const row = ui.byId(prefix + "Row");
    row.hidden = !service;
    if (!service) return;
    ui.byId(prefix + "Name").textContent = service.name;
    ui.byId(prefix + "Place").textContent = service.destinationName + ", " + service.regionName;
    ui.byId(prefix + "Price").textContent = service.priceCents === null ? "consulte" : (unit === "noite" ? "desde " : "") + Viajar.formatCents(service.priceCents) + " por " + unit;
    ui.byId(prefix + "Link").href = service.href;
  }

  function fillTicket() {
    const stay = pickStay();
    const experience = pickExperience(stay);
    fillRow("ticketStay", stay, "noite");
    fillRow("ticketOuting", experience, "pessoa");
  }

  function buildSteps() {
    steps.forEach(function (step) {
      step.element = ui.createElement("li", { class: "reserve-step" }, [
        ui.createElement("span", { class: "reserve-step-dot", "aria-hidden": "true" }),
        ui.createElement("span", {}, [ui.createElement("strong", { text: step.label }), ui.createElement("small", { text: step.detail })])
      ]);
      ui.byId("reserveSteps").append(step.element);
      if (!step.notice) return;
      step.slip = ui.createElement("div", { class: "phone-slip" }, [ui.createElement("strong", { text: step.label }), ui.createElement("span", { text: step.notice })]);
      step.slip.style.order = steps.indexOf(step) * 2;
      ui.byId("phoneSlips").append(step.slip);
    });
  }

  function press(text) {
    const isNew = text && stamp.textContent !== text;
    stamp.textContent = text;
    stamp.hidden = !text;
    stamp.dataset.tone = steps[Math.max(0, current)].id;
    if (!isNew) return;
    Viajar.motion.play(stamp, [
      { transform: "scale(2.4) rotate(6deg)", opacity: 0 },
      { transform: "scale(.94) rotate(-9deg)", opacity: 1, offset: .62 },
      { transform: "scale(1) rotate(-8deg)", opacity: 1 }
    ], { duration: 280, easing: "cubic-bezier(.5, 0, .9, .6)" });
    Viajar.motion.play(ticket, [{ translate: "0 0" }, { translate: "0 .7rem", offset: .5 }, { translate: "0 0" }], { duration: 260, delay: 150 });
  }

  function syncStatus() {
    steps.forEach(function (step, index) {
      step.element.classList.toggle("is-done", index <= current);
      if (index === current) step.element.setAttribute("aria-current", "step");
      else step.element.removeAttribute("aria-current");
    });
    press(current >= 1 ? steps[current].label : "");
  }

  function choose(index, isSilent) {
    if (index === current) return;
    const previous = current;
    current = index;
    syncStatus();
    if (isSilent || previous < 0 || index < previous || index < 1) return;
    scroll.cue("stamp", { pan: .1, rate: .94 + index * .05, delay: .12 }, 300);
  }

  function update(value, previous) {
    const isFlat = scroll.isFlat();
    const phone = ui.byId("reservePhone");
    if (isFlat) {
      ticket.style.transform = "";
      stub.style.transform = "";
      phone.style.transform = "";
      choose(2, true);
      return;
    }
    const enter = Viajar.motion.ease.outCubic(scroll.range(value, -.04, .12));
    ticket.style.transform = `translate3d(${((1 - enter) * 34).toFixed(2)}rem, ${((1 - enter) * 60).toFixed(2)}vh, 0) rotate(${scroll.mix(13, -1.6, enter).toFixed(2)}deg)`;
    const torn = scroll.smooth(scroll.range(value, steps[2].at, steps[2].at + .1));
    const tucked = scroll.smooth(scroll.range(value, steps[3].at, steps[3].at + .08));
    const reach = smallQuery.matches ? .22 : 1;
    stub.style.transform = `translate3d(${((torn * 4.4 - tucked * 1.4) * reach).toFixed(2)}rem, ${((torn * 2.6 - tucked * 1) * reach).toFixed(2)}rem, 0) rotate(${((torn * 7 - tucked * 2) * reach).toFixed(2)}deg)`;
    if (scroll.crossed(previous, value, steps[2].at + .05) > 0) scroll.cue("rip", { pan: .3, gain: .8 }, 600);
    const rise = Viajar.motion.ease.outCubic(scroll.range(value, .04, .24));
    phone.style.transform = `translate3d(0, ${((1 - rise) * 108).toFixed(2)}%, 0) rotate(${scroll.mix(9, -2, rise).toFixed(2)}deg)`;
    steps.forEach(function (step, index) {
      if (!step.slip) return;
      const amount = index <= current ? scroll.smooth(scroll.range(value, step.at + .02, step.at + .09)) : 0;
      step.slip.style.transform = `translate3d(${((1 - amount) * 9).toFixed(2)}rem, 0, 0) rotate(${scroll.mix(13, index % 2 ? 2.4 : -2.4, amount).toFixed(2)}deg)`;
      step.slip.style.opacity = scroll.range(amount, 0, .3).toFixed(2);
      step.slip.style.visibility = amount > .01 ? "visible" : "hidden";
      if (scroll.crossed(previous, value, step.at + .04) > 0) scroll.cue("notice", { pan: .5, gain: .6, rate: .96 + index * .04 }, 300);
    });
    let index = 0;
    steps.forEach((step, place) => { if (value >= step.at) index = place; });
    choose(index);
    if (scroll.crossed(previous, value, .05) > 0) scroll.cue("journey/sheet", { pan: .2 }, 900);
    ui.byId("reserveTrail").style.setProperty("--done", scroll.range(value, steps[0].at, steps[3].at).toFixed(3));
  }

  function init() {
    ticket = ui.byId("ticket");
    stub = ui.byId("ticketStub");
    stamp = ui.byId("ticketStamp");
    buildSteps();
    fillTicket();
    item = scroll.track(ui.byId("booking"), { mode: "pin", dwell: 420, beats: [.16].concat(steps.slice(1).map((step) => step.at + .11), [1]), update: update });
    choose(0, true);
  }

  return { init: init };
})();
