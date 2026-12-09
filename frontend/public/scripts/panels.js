Viajar.panels = (function () {
  const ui = Viajar.ui;
  const dialog = ui.byId("panelDialog");
  const title = ui.byId("panelTitle");
  const body = ui.byId("panelBody");

  function show(heading, content, panelName, origin) {
    const wasOpen = dialog.open;
    title.textContent = heading;
    body.replaceChildren(...content.filter(Boolean));
    ui.openDialog(dialog);
    if (!wasOpen) {
      Viajar.sound.play("open");
      Viajar.interactions.expandFrom(dialog, origin);
    }
  }

  function paragraph(text) {
    return ui.createElement("p", { text: text });
  }

  function linkButton(text, href, isPrimary) {
    return ui.createElement("a", { class: isPrimary ? "clay-button clay-button-small" : "paper-button", href: href }, [ui.createElement("span", { text: text })]);
  }

  function serviceRow(service) {
    const detail = service.priceCents === null || service.priceCents === undefined
      ? service.categoryName
      : (service.target === "experience" ? Viajar.formatCents(service.priceCents) + " por pessoa" : "desde " + Viajar.formatCents(service.priceCents) + " por noite");
    return ui.createElement("div", { class: "list-row" }, [
      ui.createElement("img", { class: "list-thumb", src: service.image, alt: "" }),
      ui.createElement("div", {}, [ui.createElement("a", { class: "list-name list-link", href: service.href, text: service.name }), ui.createElement("p", { class: "list-detail", text: detail })]),
      Viajar.session.favoriteButton(service, "round-button round-button-flat favorite-chip")
    ]);
  }

  function showDestination(id, origin) {
    const destination = Viajar.findDestination(id);
    if (!destination) return;
    const offers = Viajar.stays.concat(Viajar.experiences).filter((service) => service.destination === id);
    const counts = [Viajar.plural(destination.accommodationCount, "hospedagem publicada", "hospedagens publicadas"), Viajar.plural(destination.experienceCount, "experiência", "experiências")].join(" e ");
    show(destination.name, [
      ui.createElement("img", { class: "sheet-image", src: destination.image, alt: destination.alt }),
      ui.createElement("p", { class: "list-detail", text: "Região: " + destination.regionName + ". " + counts + "." }),
      paragraph(destination.description),
      destination.bestSeason ? ui.createElement("p", { class: "list-detail", text: "Melhor época: " + destination.bestSeason + "." }) : null,
      offers.length ? ui.createElement("div", {}, offers.map(serviceRow)) : null,
      ui.createElement("div", { class: "sheet-actions" }, [linkButton("Ver o destino", destination.href, true), linkButton("Planejar roteiro", Viajar.routes.myTrips())])
    ], null, origin);
  }

  function showRegion(id, origin) {
    const region = Viajar.findRegion(id);
    if (!region) return;
    const cities = Viajar.citiesIn(id);
    const list = ui.createElement("ul", { class: "city-list" }, cities.map(function (city) {
      return ui.createElement("li", { "data-key": city.key }, [ui.createElement("a", { class: "city-chip", href: Viajar.routes.explore({ q: city.name }), text: city.name })]);
    }));
    const empty = ui.createElement("p", { class: "list-detail", text: "Nenhum município com esse nome nesta região.", hidden: true });
    const filter = ui.createElement("input", { type: "search", id: "cityFilter", autocomplete: "off", placeholder: "Filtrar municípios" });
    filter.addEventListener("input", function () {
      const query = Viajar.normalizeText(filter.value);
      let shown = 0;
      Array.from(list.children).forEach(function (entry) {
        entry.hidden = !entry.dataset.key.includes(query);
        if (!entry.hidden) shown += 1;
      });
      empty.hidden = shown > 0;
    });
    show(region.name, [
      paragraph(region.text),
      ui.createElement("p", { class: "list-detail", text: [Viajar.plural(region.destinationCount, "destino", "destinos"), Viajar.plural(region.accommodationCount, "hospedagem", "hospedagens"), Viajar.plural(region.experienceCount, "experiência", "experiências")].join(", ") + " publicados nesta região." }),
      ui.createElement("div", {}, Viajar.destinationsIn(id).map(function (destination) {
        return ui.createElement("div", { class: "list-row" }, [
          ui.createElement("img", { class: "list-thumb", src: destination.image, alt: "" }),
          ui.createElement("a", { class: "list-name list-link", href: destination.href, text: destination.name }),
          linkButton("Ver", destination.href, true)
        ]);
      })),
      ui.createElement("div", { class: "sheet-actions" }, [linkButton("Buscar " + region.inside, Viajar.routes.explore({ region: region.id }), true)]),
      ui.createElement("label", { class: "stacked-label" }, [ui.createElement("span", { text: Viajar.plural(cities.length, "município", "municípios") + " para buscar" }), filter]),
      list,
      empty
    ], null, origin);
  }

  function openItineraryForm() {
    Viajar.go(Viajar.routes.myTrips());
  }

  function init() {
    return undefined;
  }

  return {
    init: init,
    show: show,
    openItineraryForm: openItineraryForm,
    showDestination: showDestination,
    showRegion: showRegion
  };
})();
