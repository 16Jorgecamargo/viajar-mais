window.Viajar = window.Viajar || {};

Viajar.regions = [];
Viajar.destinations = [];
Viajar.stays = [];
Viajar.experiences = [];
Viajar.seasons = [];
Viajar.stayTypes = [];
Viajar.categories = [];
Viajar.testimonials = [];
Viajar.articles = [];
Viajar.stats = {};
Viajar.activePromotion = null;

Viajar.normalizeText = function (text) {
  return String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
};

Viajar.slugify = function (text) {
  return Viajar.normalizeText(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};

Viajar.findDestination = function (id) {
  return Viajar.destinations.find((destination) => destination.id === id);
};

Viajar.findRegion = function (id) {
  return Viajar.regions.find((region) => region.id === id);
};

Viajar.regionName = function (id) {
  const region = Viajar.findRegion(id);
  return region ? region.name : "";
};

Viajar.destinationsIn = function (regionId) {
  return Viajar.destinations.filter((destination) => destination.region === regionId);
};

Viajar.findStay = function (id) {
  return Viajar.stays.find((stay) => stay.id === id);
};

Viajar.findExperience = function (id) {
  return Viajar.experiences.find((experience) => experience.id === id);
};

Viajar.staysOf = function (type) {
  return Viajar.stays.filter((stay) => stay.category === type);
};

Viajar.cities = Object.keys(Viajar.paranaMap.regions).flatMap(function (regionId) {
  return Viajar.paranaMap.regions[regionId].cities.split("|").map(function (entry) {
    const [name, x, y] = entry.split(":");
    return { name: name, region: regionId, x: Number(x), y: Number(y), key: Viajar.normalizeText(name) };
  });
}).sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));

Viajar.citiesIn = function (regionId) {
  return Viajar.cities.filter((city) => city.region === regionId);
};

Viajar.findCity = function (name) {
  const key = Viajar.normalizeText(name);
  return Viajar.cities.find((city) => city.key === key);
};

Viajar.formatMoney = function (value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 });
};

Viajar.formatCents = function (cents) {
  return Viajar.formatMoney(cents / 100);
};

Viajar.formatRating = function (value) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
};

Viajar.plural = function (count, single, many) {
  return count + " " + (count === 1 ? single : many);
};

Viajar.routes = (function () {
  function query(params) {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(function ([key, value]) {
      if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
    });
    const text = search.toString();
    return text ? "?" + text : "";
  }

  return {
    query: query,
    explore: function (params) {
      const source = params || {};
      const isExperience = source.type === "experience";
      return "/explorar" + query({
        tipo: source.type === "accommodation" ? "hospedagens" : isExperience ? "experiencias" : "",
        q: source.q,
        destino: source.destination,
        regiao: source.region,
        checkIn: isExperience ? "" : source.checkIn,
        checkOut: isExperience ? "" : source.checkOut,
        data: isExperience ? source.date : "",
        hospedes: isExperience ? source.participants : source.guests
      });
    },
    destinations: () => "/destinos",
    destination: (slug) => "/destinos/" + encodeURIComponent(slug),
    stays: () => "/hospedagens",
    stay: (slug) => "/hospedagens/" + encodeURIComponent(slug),
    experiences: () => "/experiencias",
    experience: (slug) => "/experiencias/" + encodeURIComponent(slug),
    service: (card) => card.target === "experience" ? "/experiencias/" + encodeURIComponent(card.slug) : "/hospedagens/" + encodeURIComponent(card.slug),
    trips: () => "/roteiros",
    blog: () => "/blog",
    article: (slug) => "/blog/" + encodeURIComponent(slug),
    partner: () => "/seja-parceiro",
    login: (next) => "/entrar" + query({ next: next }),
    signup: () => "/cadastro",
    account: () => "/conta",
    myTrips: () => "/conta/roteiros",
    myBookings: () => "/conta/reservas",
    myFavorites: () => "/conta/favoritos",
    myReviews: () => "/conta/avaliacoes",
    myLoyalty: () => "/conta/fidelidade",
    myNotifications: () => "/conta/notificacoes"
  };
})();

Viajar.go = function (path) {
  if (Viajar.sound) Viajar.sound.play("open");
  window.setTimeout(() => window.location.assign(path), 90);
};
