Viajar.search = (function () {
  const ui = Viajar.ui;
  const form = ui.byId("searchForm");
  const input = ui.byId("destinationInput");
  const options = ui.byId("destinationOptions");
  const datesToggle = ui.byId("datesToggle");
  const datesPopover = ui.byId("datesPopover");
  const checkIn = ui.byId("checkInInput");
  const checkOut = ui.byId("checkOutInput");
  const datesError = ui.byId("datesError");
  const guestsToggle = ui.byId("guestsToggle");
  const guestsPopover = ui.byId("guestsPopover");
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const guests = { adults: 0, children: 0 };
  let activeTab = "stays";
  let activeOption = -1;

  function matchingPlaces() {
    const query = Viajar.normalizeText(input.value);
    const highlights = Viajar.destinations.filter((destination) => Viajar.normalizeText(destination.name).includes(query)).map((destination) => ({ name: destination.name, region: destination.region, isHighlight: true }));
    if (!query) return highlights;
    const names = new Set(highlights.map((place) => Viajar.normalizeText(place.name)));
    const cities = Viajar.cities.filter((city) => city.key.includes(query) && !names.has(city.key));
    const ranked = cities.filter((city) => city.key.startsWith(query)).concat(cities.filter((city) => !city.key.startsWith(query)));
    const regions = Viajar.regions.filter((region) => Viajar.normalizeText(region.name).includes(query) && !names.has(Viajar.normalizeText(region.name))).map((region) => ({ name: region.name, region: region.id, isRegion: true }));
    return highlights.concat(regions, ranked).slice(0, 12);
  }

  function renderOptions() {
    const matches = matchingPlaces();
    activeOption = -1;
    input.removeAttribute("aria-activedescendant");
    if (!matches.length) {
      options.replaceChildren(ui.createElement("li", { class: "option-empty", text: "Nenhum município do Paraná com esse nome." }));
      return;
    }
    options.replaceChildren(...matches.map(function (place, index) {
      const option = ui.createElement("li", {
        class: "option",
        role: "option",
        id: "option-" + index,
        "data-name": place.name,
        "aria-selected": "false"
      }, [ui.createIcon(place.isRegion ? "map" : "pin"), ui.createElement("span", { text: place.name }), ui.createElement("small", { text: place.isRegion ? "região" : Viajar.regionName(place.region) || "Paraná" })]);
      option.addEventListener("pointerdown", function (event) {
        event.preventDefault();
        selectDestination(place.name);
      });
      return option;
    }));
  }

  function openOptions() {
    renderOptions();
    ui.showPopover(input, options);
  }

  function selectDestination(name) {
    input.value = name;
    Viajar.sound.play("tap");
    ui.closePopover(false);
  }

  function moveOption(direction) {
    const items = Array.from(options.querySelectorAll(".option"));
    if (!items.length) return;
    activeOption = (activeOption + direction + items.length) % items.length;
    items.forEach(function (item, index) {
      item.classList.toggle("is-active", index === activeOption);
      item.setAttribute("aria-selected", String(index === activeOption));
    });
    input.setAttribute("aria-activedescendant", items[activeOption].id);
    items[activeOption].scrollIntoView({ block: "nearest" });
  }

  function handleInputKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) openOptions();
      moveOption(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && !options.hidden && activeOption >= 0) {
      event.preventDefault();
      selectDestination(options.querySelectorAll(".option")[activeOption].dataset.name);
    } else if (event.key === "Tab") {
      ui.closePopover(false);
    }
  }

  function emptyDatesLabel() {
    return activeTab === "stays" ? "Entrada – Saída" : "Data do passeio";
  }

  function syncDatesLabel() {
    const label = ui.byId("datesLabel");
    let text = emptyDatesLabel();
    if (checkIn.value) text = ui.formatDate(checkIn.value);
    if (checkIn.value && checkOut.value && activeTab === "stays") text += " – " + ui.formatDate(checkOut.value);
    Viajar.interactions.swapText(label, text);
  }

  function datesProblem() {
    if (!checkIn.value) return activeTab === "stays" ? "Escolha a data de entrada." : "Escolha a data do passeio.";
    if (checkIn.value < ui.todayValue()) return "A data não pode estar no passado.";
    if (activeTab === "stays" && !checkOut.value) return "Escolha a data de saída.";
    if (activeTab === "stays" && checkOut.value <= checkIn.value) return "A saída precisa ser depois da entrada.";
    return "";
  }

  function applyDates() {
    const problem = datesProblem();
    ui.setFieldError(datesError, problem);
    Viajar.sound.play(problem ? "error" : "tap");
    if (problem) return;
    syncDatesLabel();
    ui.closePopover(true);
  }

  function syncGuests() {
    const total = guests.adults + guests.children;
    const words = activeTab === "stays" ? ["Hóspedes", "1 hóspede", "hóspedes"] : ["Pessoas", "1 pessoa", "pessoas"];
    const text = total > 1 ? total + " " + words[2] : words[total];
    Viajar.interactions.swapText(ui.byId("guestsLabel"), text);
    document.querySelectorAll(".stepper[data-guest]").forEach(function (stepper) {
      const kind = stepper.dataset.guest;
      Viajar.interactions.swapText(ui.byId(kind + "Count"), String(guests[kind]));
      stepper.querySelector('[data-step="-1"]').disabled = guests[kind] === 0;
      stepper.querySelector('[data-step="1"]').disabled = guests[kind] === 10;
    });
  }

  function selectTab(name, moveFocus) {
    if (name !== activeTab) Viajar.sound.play("tab");
    activeTab = name;
    tabs.forEach(function (tab) {
      const selected = tab.dataset.tab === name;
      tab.classList.toggle("is-selected", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        form.setAttribute("aria-labelledby", tab.id);
        if (moveFocus) tab.focus();
      }
    });
    const staysSelected = name === "stays";
    ui.byId("checkOutField").hidden = !staysSelected;
    ui.byId("checkInLabel").textContent = staysSelected ? "Entrada" : "Data";
    datesPopover.querySelector(".date-grid").classList.toggle("is-single", !staysSelected);
    syncDatesLabel();
    syncGuests();
    Viajar.interactions.moveTabSlab();
    Viajar.destinationList.setTab(name);
  }

  function guestTotal() {
    return guests.adults + guests.children;
  }

  function placeParams(query) {
    if (!query) return {};
    const key = Viajar.normalizeText(query);
    const destination = Viajar.destinations.find((candidate) => Viajar.normalizeText(candidate.name) === key);
    if (destination) return { destination: destination.slug };
    const region = Viajar.regions.find((candidate) => Viajar.normalizeText(candidate.name) === key);
    if (region) return { region: region.id };
    return { q: query };
  }

  function exploreUrl(query) {
    const isStays = activeTab === "stays";
    const total = guestTotal();
    const dates = isStays
      ? { checkIn: checkIn.value && checkOut.value ? checkIn.value : "", checkOut: checkIn.value && checkOut.value ? checkOut.value : "" }
      : { date: checkIn.value };
    const people = isStays ? { guests: total || "" } : { participants: total || "" };
    return Viajar.routes.explore(Object.assign({ type: isStays ? "accommodation" : "experience" }, placeParams(query), dates, people));
  }

  function submitSearch(event) {
    event.preventDefault();
    ui.closePopover(false);
    const problem = checkIn.value ? datesProblem() : "";
    if (problem) {
      ui.setFieldError(datesError, problem);
      Viajar.sound.play("error");
      ui.showPopover(datesToggle, datesPopover);
      return;
    }
    Viajar.sound.play("search");
    Viajar.go(exploreUrl(input.value.trim()));
  }

  function searchPlace(name) {
    input.value = name;
    Viajar.go(exploreUrl(name));
  }

  function focusDestination() {
    Viajar.journeyNav.revealStage();
    input.focus();
    openOptions();
  }

  function init() {
    checkIn.min = ui.todayValue();
    checkOut.min = ui.todayValue();
    input.addEventListener("click", openOptions);
    input.addEventListener("input", openOptions);
    input.addEventListener("keydown", handleInputKey);
    form.addEventListener("submit", submitSearch);
    ui.bindPopover(datesToggle, datesPopover, () => checkIn.focus());
    ui.bindPopover(guestsToggle, guestsPopover);
    ui.byId("datesApply").addEventListener("click", applyDates);
    checkIn.addEventListener("change", function () {
      checkOut.min = checkIn.value || ui.todayValue();
    });
    document.querySelectorAll(".stepper[data-guest] .step-button").forEach(function (button) {
      button.addEventListener("click", function () {
        const kind = button.closest(".stepper").dataset.guest;
        Viajar.sound.play(Number(button.dataset.step) > 0 ? "plus" : "minus");
        guests[kind] = Math.min(10, Math.max(0, guests[kind] + Number(button.dataset.step)));
        syncGuests();
      });
    });
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", () => selectTab(tab.dataset.tab));
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        selectTab(tabs[(index + 1) % tabs.length].dataset.tab, true);
      });
    });
    selectTab("stays");
  }

  return {
    init: init,
    selectTab: selectTab,
    focusDestination: focusDestination,
    searchPlace: searchPlace,
    tab: () => activeTab,
    clearDestination: function () {
      input.value = "";
    }
  };
})();
