Viajar.destinationList = (function () {
  const ui = Viajar.ui;
  const track = ui.byId("cardTrack");
  const dots = ui.byId("carouselDots");
  const status = ui.byId("resultStatus");
  const categoryList = ui.byId("categoryList");
  const viewAllButton = ui.byId("viewAllButton");
  const filters = { category: null, stay: null, query: "" };
  let tab = "stays";
  let near = null;
  const cards = new Map();
  let visibleItems = [];
  let scrollFrame = 0;
  let hasRendered = false;
  let isReady = false;

  function servicesFor(kind) {
    return kind === "stay" ? Viajar.stays : Viajar.experiences;
  }

  function applyFilters() {
    const list = searchList();
    return list.filter(function (destination) {
      const matchesCategory = !filters.category || servicesFor("category").some((service) => service.category === filters.category && service.destination === destination.id);
      const matchesStay = !filters.stay || servicesFor("stay").some((service) => service.category === filters.stay && service.destination === destination.id);
      return matchesCategory && matchesStay;
    });
  }

  function searchList() {
    const query = Viajar.normalizeText(filters.query);
    near = null;
    if (!query) return Viajar.destinations;
    const region = Viajar.regions.find((candidate) => Viajar.normalizeText(candidate.name) === query);
    const exact = Viajar.destinations.filter((destination) => [destination.name, destination.city].some((name) => Viajar.normalizeText(name) === query));
    if (exact.length) return exact;
    if (region) return Viajar.destinationsIn(region.id);
    const partial = Viajar.destinations.filter((destination) => Viajar.normalizeText(destination.name).includes(query));
    if (partial.length) return partial;
    const city = Viajar.findCity(filters.query) || Viajar.cities.find((candidate) => candidate.key.startsWith(query));
    if (!city) return [];
    near = city;
    return Viajar.destinationsIn(city.region);
  }

  function createCard(destination) {
    const image = ui.createElement("img", { class: "card-image", src: destination.image, alt: destination.alt, width: 642, height: 302, loading: "lazy" });
    image.addEventListener("error", function () {
      image.alt = "Imagem indisponível";
    });
    const openLink = ui.createElement("a", { class: "card-open", href: destination.href, text: destination.name });
    const counts = [destination.accommodationCount ? Viajar.plural(destination.accommodationCount, "hospedagem", "hospedagens") : "", destination.experienceCount ? Viajar.plural(destination.experienceCount, "experiência", "experiências") : ""].filter(Boolean).join(" · ");
    return ui.createElement("li", { class: "card" }, [
      ui.createElement("div", { class: "card-media" }, [image, counts ? ui.createElement("span", { class: "card-count", text: counts }) : null]),
      ui.createElement("div", { class: "card-footer" }, [ui.createIcon("pin"), openLink, ui.createElement("span", { class: "card-region", text: destination.regionName })])
    ]);
  }

  function cardFor(destination) {
    if (!cards.has(destination.id)) cards.set(destination.id, createCard(destination));
    return cards.get(destination.id);
  }

  function createEmptyState() {
    return ui.createElement("li", { class: "empty-state" }, [
      ui.createElement("p", { text: "Nenhum destino em destaque combina com essa busca. Tente outra cidade, região ou categoria." }),
      ui.createElement("button", { class: "clay-button clay-button-small", type: "button", text: "Limpar filtros", onClick: reset })
    ]);
  }

  function cardsPerView() {
    const card = track.querySelector(".card");
    if (!card) return 1;
    return Math.max(1, Math.round(track.clientWidth / card.offsetWidth - .15));
  }

  function cardStep() {
    const cards = track.querySelectorAll(".card");
    return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
  }

  function renderDots() {
    const perView = cardsPerView();
    const count = Math.ceil(visibleItems.length / perView);
    dots.replaceChildren();
    dots.hidden = count < 2 || count > 14;
    for (let index = 0; index < count; index += 1) {
      const first = Math.min(index * perView, Math.max(0, visibleItems.length - perView));
      dots.append(ui.createElement("button", {
        class: "dot",
        type: "button",
        "aria-label": "Mostrar a partir de " + visibleItems[first].name,
        onClick: function () {
          track.scrollTo({ left: first * cardStep() });
          Viajar.sound.play("flick");
        }
      }));
    }
    syncDots();
  }

  function syncDots() {
    const maxScroll = track.scrollWidth - track.clientWidth;
    const atEnd = maxScroll > 0 && track.scrollLeft >= maxScroll - 4;
    const active = atEnd ? dots.children.length - 1 : Math.round(track.scrollLeft / cardStep() / cardsPerView());
    Array.from(dots.children).forEach(function (dot, index) {
      dot.setAttribute("aria-current", String(index === active));
    });
  }

  function syncStatus() {
    const filtered = Boolean(filters.category || filters.stay || filters.query);
    status.hidden = !filtered;
    const nearRegion = near ? Viajar.findRegion(near.region) : null;
    if (filtered) Viajar.interactions.swapText(status, nearRegion ? "Perto de " + near.name + ", " + nearRegion.inside + ": " + Viajar.plural(visibleItems.length, "destino", "destinos") : Viajar.plural(visibleItems.length, "destino encontrado", "destinos encontrados"));
    viewAllButton.setAttribute("aria-pressed", String(filtered));
    Viajar.interactions.swapText(viewAllButton.querySelector("span"), filtered ? "Limpar filtro" : "Ver todos");
  }

  function syncCategories() {
    categoryList.querySelectorAll(".category").forEach(function (button) {
      const selected = button.dataset.category === filters.category || button.dataset.stay === filters.stay;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function render() {
    const isFirst = !track.children.length;
    const previousRects = Viajar.interactions.captureRects(Array.from(track.children));
    visibleItems = applyFilters();
    const content = visibleItems.length ? visibleItems.map(cardFor) : [createEmptyState()];
    track.replaceChildren(...content);
    track.scrollLeft = 0;
    if (!isFirst) Viajar.interactions.flip(content, previousRects);
    syncCategories();
    syncStatus();
    renderDots();
  }

  function choose(kind, option) {
    filters[kind] = filters[kind] === option.id ? null : option.id;
    if (!filters[kind]) Viajar.sound.play("flick");
    else if (kind === "category" && option.sound) Viajar.sound.playCategory(option.sound);
    else Viajar.sound.play("buckle", { rate: .9 + Math.max(0, Viajar.stayTypes.indexOf(option)) * .06 });
    render();
  }

  function renderCategories() {
    const kind = tab === "stays" ? "stay" : "category";
    const list = tab === "stays" ? Viajar.stayTypes : Viajar.categories;
    ui.byId("categories").setAttribute("aria-label", tab === "stays" ? "Destinos por tipo de hospedagem" : "Destinos por tipo de experiência");
    categoryList.replaceChildren(...list.map(function (option, index) {
      const button = ui.createElement("button", {
        class: "category",
        type: "button",
        ["data-" + kind]: option.id,
        "data-tone": option.tone,
        "aria-pressed": "false",
        title: "Destinos com " + option.single.toLowerCase(),
        onClick: () => choose(kind, option)
      }, [ui.createIcon(option.icon, "0 0 " + option.ratio), ui.createElement("span", { text: option.label })]);
      const element = ui.createElement("li", {}, [button]);
      if (hasRendered) Viajar.motion.play(button, [{ transform: "perspective(60rem) rotateX(-88deg)" }, { transform: "perspective(60rem) rotateX(14deg)", offset: .7 }, { transform: "perspective(60rem) rotateX(0deg)" }], { duration: 460, delay: index * 42, easing: "ease-out" });
      return element;
    }));
    hasRendered = true;
  }

  function setTab(name) {
    if (name === tab) return;
    tab = name;
    if (!isReady) return;
    filters.category = null;
    filters.stay = null;
    renderCategories();
    render();
  }

  function reset() {
    filters.category = null;
    filters.stay = null;
    filters.query = "";
    Viajar.search.clearDestination();
    render();
  }

  function search(query) {
    filters.category = null;
    filters.stay = null;
    filters.query = query;
    render();
    return visibleItems.length;
  }

  function focusSection() {
    Viajar.scroll.goToScene(ui.byId("featured"));
    ui.byId("destinationsTitle").focus({ preventScroll: true });
  }

  function init() {
    isReady = true;
    renderCategories();
    render();
    track.addEventListener("scroll", function () {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(syncDots);
    }, { passive: true });
    window.addEventListener("resize", renderDots);
    viewAllButton.addEventListener("click", function () {
      if (filters.category || filters.stay || filters.query) reset();
      else Viajar.go(Viajar.routes.destinations());
    });
  }

  return { init: init, search: search, reset: reset, setTab: setTab, focusSection: focusSection };
})();
