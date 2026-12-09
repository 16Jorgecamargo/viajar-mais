Viajar.newsletter = (function () {
  const ui = Viajar.ui;
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let form;
  let input;
  let error;
  let success;
  let button;
  let isSending = false;

  function problem(value) {
    if (!value) return "Escreva o seu e-mail.";
    if (value.length > 160 || !pattern.test(value)) return "Confira o e-mail: falta algo como nome@provedor.com.";
    return "";
  }

  function setBusy(busy) {
    isSending = busy;
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
    button.querySelector("span").textContent = busy ? "Enviando…" : "Quero receber";
  }

  function showError(message) {
    ui.setFieldError(error, message);
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function succeed(email) {
    form.hidden = true;
    ui.byId("newsletterSentTo").textContent = email;
    success.hidden = false;
    success.focus();
    Viajar.sound.play("stamp");
    Viajar.motion.play(ui.byId("letterSeal"), [
      { transform: "scale(2.6) rotate(-8deg)", opacity: 0 },
      { transform: "scale(.94) rotate(-14deg)", opacity: 1, offset: .62 },
      { transform: "scale(1) rotate(-12deg)", opacity: 1 }
    ], { duration: 300, easing: "cubic-bezier(.5, 0, .9, .6)" });
    ui.byId("letterSeal").classList.add("is-pressed");
  }

  function submit(event) {
    event.preventDefault();
    if (isSending) return;
    const email = input.value.trim().toLowerCase();
    const missing = problem(email);
    showError(missing);
    if (missing) {
      Viajar.sound.play("error");
      input.focus();
      return;
    }
    setBusy(true);
    Viajar.session.request("/newsletter/subscribe", { method: "POST", body: JSON.stringify({ email: email }) })
      .then(function (response) {
        if (response.ok) {
          succeed(email);
          return;
        }
        return Viajar.session.readError(response).then(function (message) {
          Viajar.sound.play("error");
          showError(response.status === 429 ? "Muitas tentativas seguidas. Aguarde um minuto e tente de novo." : message || "Não conseguimos inscrever agora. Tente de novo em instantes.");
        });
      })
      .catch(function () {
        Viajar.sound.play("error");
        showError("Sem conexão com o servidor. Confira a internet e tente de novo.");
      })
      .finally(() => setBusy(false));
  }

  function reset() {
    success.hidden = true;
    form.hidden = false;
    form.reset();
    showError("");
    ui.byId("letterSeal").classList.remove("is-pressed");
    input.focus();
  }

  function init() {
    form = ui.byId("newsletterForm");
    input = ui.byId("newsletterEmail");
    error = ui.byId("newsletterError");
    success = ui.byId("newsletterSuccess");
    button = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", submit);
    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid") === "true" && !problem(input.value.trim())) showError("");
    });
    ui.byId("newsletterAgain").addEventListener("click", reset);
  }

  return { init: init };
})();
