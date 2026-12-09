Viajar.promo = (function () {
  const ui = Viajar.ui;
  const dismissKey = "promoDismissed";

  function discountText(coupon) {
    return coupon.discountType === "percent" ? coupon.discountValue + "% de desconto" : Viajar.formatCents(coupon.discountValue) + " de desconto";
  }

  function copy(code, button) {
    const done = function () {
      button.classList.add("is-copied");
      button.querySelector("span").textContent = "Copiado";
      Viajar.sound.play("stamp", { gain: .6 });
      ui.showToast("Cupom " + code + " copiado. Use no pagamento da reserva.");
      setTimeout(function () {
        button.classList.remove("is-copied");
        button.querySelector("span").textContent = "Copiar";
      }, 2400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(code).then(done, () => ui.showToast("Não deu para copiar. O cupom é " + code + "."));
      return;
    }
    const field = ui.createElement("textarea", { class: "visually-hidden", readonly: true });
    field.value = code;
    document.body.append(field);
    field.select();
    const worked = document.execCommand && document.execCommand("copy");
    field.remove();
    if (worked) done();
    else ui.showToast("Não deu para copiar. O cupom é " + code + ".");
  }

  function dismiss(bar) {
    Viajar.storage.writeSession(dismissKey, bar.dataset.promotion);
    Viajar.sound.play("rip", { gain: .5 });
    bar.classList.add("is-leaving");
    setTimeout(() => { bar.hidden = true; }, Viajar.motion.isEnabled() ? 360 : 0);
  }

  function init() {
    const promotion = Viajar.activePromotion;
    const bar = ui.byId("promoBar");
    if (!promotion || Viajar.storage.readSession(dismissKey) === promotion.id) {
      bar.hidden = true;
      return;
    }
    bar.dataset.promotion = promotion.id;
    ui.byId("promoTitle").textContent = promotion.title;
    ui.byId("promoText").textContent = promotion.coupon ? discountText(promotion.coupon) + " em hospedagens e experiências" : promotion.subtitle;
    ui.byId("promoText").title = promotion.subtitle;
    const code = ui.byId("promoCode");
    const copyButton = ui.byId("promoCopy");
    if (promotion.coupon) {
      code.textContent = promotion.coupon.code;
      copyButton.setAttribute("aria-label", "Copiar o cupom " + promotion.coupon.code);
      copyButton.addEventListener("click", () => copy(promotion.coupon.code, copyButton));
    } else {
      code.parentElement.hidden = true;
    }
    ui.byId("promoClose").addEventListener("click", () => dismiss(bar));
    bar.hidden = false;
  }

  return { init: init };
})();
