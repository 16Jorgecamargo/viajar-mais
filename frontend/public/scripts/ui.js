Viajar.ui = (function () {
  let toastTimer = 0;
  let openPopover = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function createElement(tag, attributes, children) {
    const element = document.createElement(tag);
    Object.entries(attributes || {}).forEach(function ([name, value]) {
      if (value === null || value === undefined || value === false) return;
      if (name === "text") element.textContent = value;
      else if (name === "onClick") element.addEventListener("click", value);
      else element.setAttribute(name, value === true ? "" : value);
    });
    (children || []).forEach(function (child) {
      if (child) element.append(child);
    });
    return element;
  }

  function createIcon(name, viewBox) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    const use = document.createElementNS(namespace, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    if (viewBox) svg.setAttribute("viewBox", viewBox);
    use.setAttribute("href", "#icon-" + name);
    svg.append(use);
    return svg;
  }

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    if (toast.matches(":popover-open")) toast.hidePopover();
    toast.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toast.matches(":popover-open")) toast.hidePopover();
    }, 3600);
  }

  function closePopover(restoreFocus) {
    if (!openPopover) return;
    const { trigger, panel } = openPopover;
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    openPopover = null;
    if (restoreFocus) trigger.focus();
  }

  function revealPopover(panel) {
    requestAnimationFrame(function () {
      const unfolding = panel.getAnimations().map((animation) => animation.finished);
      Promise.allSettled(unfolding).then(function () {
        if (!panel.hidden) panel.scrollIntoView({ block: "nearest", inline: "nearest", behavior: Viajar.motion.isEnabled() ? "smooth" : "auto" });
      });
    });
  }

  function showPopover(trigger, panel) {
    if (openPopover && openPopover.panel === panel) return;
    closePopover(false);
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    openPopover = { trigger: trigger, panel: panel };
    revealPopover(panel);
  }

  function bindPopover(trigger, panel, onOpen) {
    trigger.addEventListener("click", function () {
      if (!panel.hidden) {
        closePopover(false);
        return;
      }
      showPopover(trigger, panel);
      Viajar.sound.play(trigger.dataset.sound || "flick", { pan: Viajar.sound.panFor(trigger) });
      if (onOpen) onOpen();
    });
  }

  function openDialog(dialog) {
    closePopover(false);
    if (!dialog.open) dialog.showModal();
  }

  function setFieldError(element, message) {
    element.textContent = message || "";
    element.hidden = !message;
  }

  function todayValue() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function formatDate(value, options) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("pt-BR", options || { day: "2-digit", month: "short" }).replace(".", "").replace(options ? "" : " de ", options ? "" : " ");
  }

  document.addEventListener("pointerdown", function (event) {
    if (!openPopover) return;
    const inside = openPopover.panel.contains(event.target) || openPopover.trigger.contains(event.target);
    if (!inside) closePopover(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && openPopover) closePopover(true);
  });

  document.addEventListener("click", function (event) {
    if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog").close();
    if (event.target.matches("dialog")) event.target.close();
  });

  return {
    byId: byId,
    createElement: createElement,
    createIcon: createIcon,
    showToast: showToast,
    showPopover: showPopover,
    closePopover: closePopover,
    bindPopover: bindPopover,
    openDialog: openDialog,
    setFieldError: setFieldError,
    todayValue: todayValue,
    formatDate: formatDate
  };
})();
