(function () {
  const ui = Viajar.ui;
  const sidebar = ui.byId("sidebar");
  const menuToggle = ui.byId("menuToggle");
  const scrim = ui.byId("scrim");

  function setMenu(open, isQuiet) {
    if (!isQuiet) Viajar.sound.play(open ? "drawer-open" : "drawer-close");
    sidebar.classList.toggle("is-open", open);
    scrim.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    if (open) sidebar.querySelector(".nav-item").focus();
  }

  const actions = {
    home: function () {
      if (Viajar.landing.isReady()) Viajar.destinationList.reset();
      Viajar.scroll.go(0);
      ui.byId("main").focus({ preventScroll: true });
    },
    toggleMotion: function () {
      Viajar.motion.setPaused(!Viajar.motion.isPaused());
      Viajar.sound.play("lamp", { rate: Viajar.motion.isPaused() ? .86 : 1 });
      syncMotionToggle();
    }
  };

  function syncMotionToggle() {
    document.querySelectorAll('[data-action="toggleMotion"]').forEach(function (toggle) {
      toggle.textContent = Viajar.motion.isPaused() ? "Retomar animações" : "Pausar animações";
    });
  }

  function loadScene() {
    const scene = ui.byId("scene");
    if (Viajar.motion.isEnabled()) scene.classList.add("is-loading");
    return Viajar.scene.load(ui.byId("sceneCanvas")).then(() => scene.classList.remove("is-loading"));
  }

  function syncAccount(user) {
    const link = ui.byId("accountLink");
    const label = ui.byId("accountLabel");
    const bell = ui.byId("notificationsLink");
    link.href = Viajar.session.home();
    label.textContent = user ? "Minha conta" : "Entrar";
    link.setAttribute("aria-label", user ? "Minha conta, " + user.name.split(" ")[0] : "Entrar");
    link.classList.toggle("is-signed", Boolean(user));
    bell.hidden = !user || user.roles.includes("admin");
  }

  function startData() {
    Viajar.landing.load().then(function () {
      Viajar.landingStates.clear();
      Viajar.promo.init();
      Viajar.destinationList.init();
      Viajar.journey.initData();
      Viajar.session.syncFavoriteButtons();
    }).catch(function () {
      Viajar.landingStates.fail(startData);
    });
  }

  document.addEventListener("click", function (event) {
    const trigger = event.target.closest("[data-action]");
    if (!trigger || !actions[trigger.dataset.action]) return;
    const wasOpen = sidebar.classList.contains("is-open");
    if (wasOpen) setMenu(false, true);
    actions[trigger.dataset.action]();
    if (wasOpen && !Viajar.sound.playedWithin(40)) Viajar.sound.play("drawer-close");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });

  menuToggle.addEventListener("click", () => setMenu(!sidebar.classList.contains("is-open")));
  scrim.addEventListener("click", () => setMenu(false));
  ui.byId("searchShortcut").addEventListener("click", () => Viajar.search.focusDestination());

  Viajar.session.subscribe(syncAccount);
  Viajar.session.load();
  syncMotionToggle();
  Viajar.intro.splitTitle();
  Viajar.interactions.init();
  Viajar.search.init();
  Viajar.panels.init();
  Viajar.wind.init();
  Viajar.soundControls.init();
  Viajar.sound.init();
  Viajar.journey.init();
  startData();
  const sceneLoaded = loadScene();
  Viajar.entry.start(function () {
    Viajar.intro.run();
    Viajar.journeyBird.takeOff();
    sceneLoaded.then(Viajar.scene.start);
  });
})();
