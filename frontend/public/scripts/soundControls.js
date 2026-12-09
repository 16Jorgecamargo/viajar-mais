Viajar.soundControls = (function () {
  const ui = Viajar.ui;
  const toggle = ui.byId("soundToggle");
  const effects = ui.byId("soundEffects");
  const ambience = ui.byId("soundAmbience");
  const volume = ui.byId("soundVolume");
  const volumeValue = ui.byId("soundVolumeValue");

  function sync(settings) {
    const silent = (!settings.effects && !settings.ambience) || settings.volume === 0;
    effects.checked = settings.effects;
    ambience.checked = settings.ambience;
    volume.value = settings.volume;
    volume.style.setProperty("--fill", settings.volume + "%");
    volumeValue.textContent = settings.volume + "%";
    toggle.classList.toggle("is-silent", silent);
    toggle.classList.toggle("is-sounding", settings.ambience && !silent);
    toggle.setAttribute("aria-label", silent ? "Som, desligado" : "Som, ligado");
    toggle.querySelector("use").setAttribute("href", silent ? "#icon-sound-off" : "#icon-sound");
  }

  function bindSwitch(input, name) {
    input.addEventListener("change", function () {
      if (!input.checked) Viajar.sound.play("lamp", { rate: .86 });
      Viajar.sound.update(name, input.checked);
      if (input.checked) Viajar.sound.play("lamp");
    });
  }

  function init() {
    ui.bindPopover(toggle, ui.byId("soundPopover"));
    bindSwitch(effects, "effects");
    bindSwitch(ambience, "ambience");
    volume.addEventListener("input", () => Viajar.sound.update("volume", Number(volume.value)));
    volume.addEventListener("change", () => Viajar.sound.play("tap"));
    Viajar.sound.subscribe(sync);
    sync(Viajar.sound.settings());
  }

  return { init: init };
})();
