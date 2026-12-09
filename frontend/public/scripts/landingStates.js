Viajar.landingStates = (function () {
  const ui = Viajar.ui;

  function slots() {
    return Array.from(document.querySelectorAll("[data-slot]"));
  }

  function clear() {
    slots().forEach(function (slot) {
      slot.querySelectorAll(":scope > .paper-skeleton, :scope > .slot-error").forEach((child) => child.remove());
      slot.removeAttribute("aria-busy");
    });
    document.querySelectorAll(".is-pending").forEach((element) => element.classList.remove("is-pending"));
  }

  function errorCard(retry, isList, isMain) {
    const button = ui.createElement("button", { class: "clay-button clay-button-small", type: "button", text: "Tentar de novo" });
    button.addEventListener("click", function () {
      button.disabled = true;
      button.textContent = "Carregando…";
      retry();
    });
    return ui.createElement(isList ? "li" : "div", { class: "slot-error" + (isMain ? " is-main" : ""), role: isMain ? "alert" : null }, [
      isMain ? ui.createElement("img", { class: "slot-error-art", src: "assets/images/journey/capybara.webp", alt: "", width: 513, height: 278 }) : null,
      ui.createElement("p", { class: "slot-error-title", text: isMain ? "Não conseguimos trazer os destinos agora." : "Esta parte não carregou." }),
      isMain ? ui.createElement("p", { class: "slot-error-text", text: "A conexão com o servidor falhou. Nada foi perdido: tente de novo em instantes." }) : null,
      button
    ]);
  }

  function fail(retry) {
    slots().forEach(function (slot) {
      slot.querySelectorAll(":scope > .paper-skeleton, :scope > .slot-error").forEach((child) => child.remove());
      slot.removeAttribute("aria-busy");
      if (slot.dataset.slot === "quiet") return;
      const isList = slot.tagName === "UL" || slot.tagName === "OL";
      slot.append(errorCard(retry, isList, slot.dataset.slot === "main"));
    });
  }

  return { clear: clear, fail: fail };
})();
