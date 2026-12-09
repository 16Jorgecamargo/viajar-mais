Viajar.journeyPartner = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const path = [
    { label: "Cadastro", text: "Dados do negócio e do responsável." },
    { label: "Análise", text: "A administração aprova antes de qualquer publicação." },
    { label: "Anúncio", text: "Quartos ou sessões, preço, vagas e política de cancelamento." },
    { label: "Reservas", text: "O anúncio aparece na busca e a agenda se atualiza sozinha." }
  ];
  let marks = [];

  function buildPath() {
    path.forEach(function (step) {
      const element = ui.createElement("li", { class: "partner-step" }, [
        ui.createElement("img", { src: "assets/images/journey/pin.webp", alt: "", width: 92, height: 113 }),
        ui.createElement("strong", { text: step.label }),
        ui.createElement("span", { text: step.text })
      ]);
      ui.byId("partnerPath").append(element);
      marks.push(element);
    });
  }

  function house(value, previous) {
    const element = ui.byId("pocketHouse");
    const inn = ui.byId("pocketChalet");
    if (scroll.isFlat()) {
      [element, inn].concat(marks).forEach(function (target) {
        target.style.transform = "";
        target.style.opacity = "";
      });
      marks.forEach((mark) => mark.classList.add("is-set"));
      return;
    }
    const rise = Viajar.motion.ease.outCubic(scroll.range(value, .1, .42));
    const later = Viajar.motion.ease.outCubic(scroll.range(value, .18, .48));
    element.style.transform = `translate3d(0, ${((1 - rise) * 9).toFixed(2)}rem, 0) scale(${scroll.mix(.8, 1, rise).toFixed(3)})`;
    element.style.opacity = scroll.range(value, .08, .16).toFixed(2);
    inn.style.transform = `translate3d(0, ${((1 - later) * 11).toFixed(2)}rem, 0) scale(${scroll.mix(.78, 1, later).toFixed(3)})`;
    inn.style.opacity = scroll.range(value, .14, .22).toFixed(2);
    ui.byId("houseSun").style.transform = `translate3d(0, ${scroll.mix(16, -6, scroll.range(value, .1, .8)).toFixed(2)}rem, 0)`;
    ui.byId("houseCloud").style.transform = `translate3d(${scroll.mix(-8, 10, value).toFixed(2)}rem, 0, 0)`;
    if (scroll.crossed(previous, value, .22) > 0) scroll.cue("journey/plop", { pan: .4, rate: .9 }, 300);
    if (scroll.crossed(previous, value, .3) > 0) scroll.cue("journey/plop", { pan: .6, rate: 1.1 }, 300);
  }

  function walk(value, previous) {
    if (scroll.isFlat()) {
      marks.forEach((mark) => mark.classList.add("is-set"));
      ui.byId("partnerPath").style.setProperty("--done", "1");
      return;
    }
    ui.byId("partnerPath").style.setProperty("--done", scroll.range(value, .24, .6).toFixed(3));
    marks.forEach(function (mark, index) {
      const at = .24 + index * .115;
      mark.classList.toggle("is-set", value >= at);
      if (scroll.crossed(previous, value, at) > 0) scroll.cue("journey/pin", { rate: .92 + index * .06, gain: .8, pan: index * .4 - .6 }, 80);
    });
  }

  function fill() {
    const note = ui.byId("partnerDraftNote");
    const partners = Viajar.stats.approvedPartners;
    if (!partners) return;
    note.textContent = Viajar.plural(partners, "parceiro aprovado já recebe", "parceiros aprovados já recebem") + " reservas por aqui, com " + Viajar.plural(Viajar.stats.publishedAccommodations || 0, "hospedagem", "hospedagens") + " e " + Viajar.plural(Viajar.stats.publishedExperiences || 0, "experiência", "experiências") + " publicadas.";
    note.hidden = false;
  }

  function init() {
    buildPath();
    scroll.track(ui.byId("pocketHouseRow"), { beats: ["center"], dwell: 520, update: house });
    scroll.track(ui.byId("partnerPath"), { beats: ["center"], dwell: 420, update: walk });
  }

  return { init: init, fill: fill };
})();
