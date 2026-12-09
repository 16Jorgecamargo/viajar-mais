Viajar.journeyQuestions = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const motion = Viajar.motion;
  const entries = [];
  const questions = [
    { question: "Planejar já reserva a minha vaga?", answer: "Não. Roteiro e favorito só organizam a viagem. A vaga fica garantida quando a reserva é feita e o pagamento é aprovado." },
    { question: "Como o preço é calculado?", answer: "Na hospedagem, a diária de cada noite do período. Na experiência, o preço por participante. Cupons entram antes do pagamento, e o total não muda depois da reserva." },
    { question: "O pagamento é de verdade?", answer: "Não. Este é um projeto acadêmico: o pagamento é simulado, aprova ou recusa, e nenhum dado de cartão é pedido." },
    { question: "Posso cancelar ou mudar a data?", answer: "Sim, em Minhas reservas. O estorno segue a política de cancelamento do anúncio, mostrada antes do pagamento. Mudar a data confere de novo a disponibilidade e o preço." },
    { question: "Quem pode avaliar?", answer: "Só quem concluiu a reserva. Comentários podem ser denunciados e passam por moderação." },
    { question: "O comprovante vale como nota fiscal?", answer: "Não. Ele mostra os dados da reserva e do pagamento simulado, sem valor fiscal." },
    { question: "E os meus dados?", answer: "Ficam na sua conta. Em Configurações você troca a senha, escolhe os avisos e pode pedir a exclusão da conta." }
  ];
  const packs = [
    { selector: ".pack-map", tilt: 3, turn: -14 },
    { selector: ".pack-tag", tilt: -7, turn: 24 },
    { selector: ".pack-phone", tilt: 9, turn: -22 },
    { selector: ".pack-compass", tilt: -6, turn: 40 },
    { selector: ".pack-binoculars", tilt: -12, turn: -30 },
    { selector: ".pack-stamp", tilt: 8, turn: 26 },
    { selector: ".pack-photo", tilt: -5, turn: -20 }
  ];
  const order = [4, 5, 0, 1, 6, 3, 2];
  let trail;
  let trailLength = 1;

  function toggle(entry) {
    const willOpen = entry.button.getAttribute("aria-expanded") !== "true";
    entries.forEach((other) => set(other, other === entry && willOpen));
    Viajar.sound.play(willOpen ? "journey/page" : "close", { rate: willOpen ? 1.12 : 1 });
    if (willOpen) lift(packs[entries.indexOf(entry)]);
    if (willOpen) motion.play(ui.byId("capybara"), [{ translate: "0 0" }, { translate: "0 -2rem", offset: .4 }, { translate: "0 0" }], { duration: 560, easing: Viajar.intro.spring });
  }

  function lift(pack) {
    if (!pack) return;
    motion.play(pack.element, [
      { translate: "0 0", scale: "1", rotate: "0deg" },
      { translate: "0 -2.2rem", scale: "1.12", rotate: -pack.tilt * .8 + "deg", offset: .4 },
      { translate: "0 0", scale: "1", rotate: "0deg" }
    ], { duration: 780, easing: Viajar.intro.spring });
  }

  function arrange(value, previous) {
    const isFlat = scroll.isFlat();
    order.forEach(function (index, place) {
      const pack = packs[index];
      const start = .24 + place * .036;
      const raw = isFlat ? 1 : scroll.range(value, start, start + .1);
      const amount = raw <= 0 ? 0 : raw >= 1 ? 1 : motion.ease.outBack(raw);
      pack.element.style.opacity = scroll.range(raw, 0, .25).toFixed(2);
      pack.element.style.transform = `translate3d(0, ${((1 - amount) * -7).toFixed(2)}rem, 0) rotate(${(pack.tilt + (1 - amount) * pack.turn).toFixed(2)}deg) scale(${(.5 + amount * .5).toFixed(3)})`;
      if (!isFlat && scroll.crossed(previous, value, start + .05) > 0) scroll.cue("journey/pin", { rate: .9 + place * .05, gain: .45, pan: .5 }, 60);
    });
    trail.style.strokeDashoffset = (trailLength * (isFlat ? 0 : 1 - scroll.smooth(scroll.range(value, .26, .56)))).toFixed(1);
  }

  function set(entry, isOpen) {
    if ((entry.button.getAttribute("aria-expanded") === "true") === isOpen) return;
    entry.button.setAttribute("aria-expanded", String(isOpen));
    entry.element.classList.toggle("is-open", isOpen);
    entry.panel.inert = !isOpen;
  }

  function build() {
    questions.forEach(function (item, index) {
      const panel = ui.createElement("div", { class: "question-panel", id: "question-" + index, role: "region", "aria-labelledby": "question-title-" + index }, [ui.createElement("div", { class: "question-clip" }, [ui.createElement("p", { text: item.answer })])]);
      const button = ui.createElement("button", { class: "question-button", type: "button", id: "question-title-" + index, "aria-expanded": "false", "aria-controls": "question-" + index }, [ui.createElement("span", { text: item.question }), ui.createIcon("chevron", "0 0 24 24")]);
      const element = ui.createElement("li", { class: "question" }, [ui.createElement("h3", {}, [button]), panel]);
      const entry = { element: element, button: button, panel: panel };
      panel.inert = true;
      button.addEventListener("click", () => toggle(entry));
      ui.byId("questionList").append(element);
      entries.push(entry);
    });
  }

  function peek(value, previous) {
    arrange(value, previous);
    const animal = ui.byId("capybara");
    if (scroll.isFlat()) {
      animal.style.transform = "";
      return;
    }
    const raw = scroll.range(value, .3, .48);
    const up = raw < 1 ? motion.ease.outBack(raw) : 1;
    animal.style.transform = `translate3d(${((1 - up) * 6).toFixed(2)}rem, ${((1 - up) * 92).toFixed(2)}%, 0) rotate(${((1 - up) * 8).toFixed(2)}deg)`;
    if (scroll.crossed(previous, value, .34) > 0) scroll.cue("journey/plop", { pan: .5 }, 900);
    if (scroll.crossed(previous, value, .32) > 0) scroll.cue("journey/leaves", { pan: .5, gain: .7 }, 900);
  }

  function init() {
    build();
    packs.forEach((pack) => { pack.element = document.querySelector(pack.selector); });
    trail = ui.byId("packingReveal");
    trailLength = trail.getTotalLength();
    trail.style.strokeDasharray = trailLength + " " + trailLength;
    scroll.track(ui.byId("questions"), { mode: "enter", span: 1.6, beats: ["center"], dwell: 420, update: peek });
  }

  return { init: init };
})();
