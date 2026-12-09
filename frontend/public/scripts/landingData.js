Viajar.landing = (function () {
  const endpoint = "/api/v1/public/landing";
  const preferredStayOrder = ["hotel", "pousada", "chale", "resort", "casa-de-temporada"];
  let pending = null;
  let isReady = false;

  function replace(list, items) {
    list.splice(0, list.length, ...items);
  }

  function mapRegion(region) {
    const art = Viajar.regionArt[region.code] || {};
    return {
      id: region.code,
      name: region.name,
      text: region.description || "",
      color: region.color,
      destinationCount: region.destinationCount,
      accommodationCount: region.accommodationCount,
      experienceCount: region.experienceCount,
      inside: art.inside || "em " + region.name,
      from: art.from || "de " + region.name,
      landmark: art.landmark || null,
      mix: art.mix || { ambience: 1 }
    };
  }

  function mapDestination(destination) {
    const spot = Number.isFinite(destination.mapX) && Number.isFinite(destination.mapY) ? [destination.mapX, destination.mapY] : null;
    return {
      id: destination.slug,
      uuid: destination.id,
      slug: destination.slug,
      name: destination.name,
      city: destination.name,
      region: destination.region.code,
      regionName: destination.region.name,
      image: destination.coverImage || "assets/images/journey/map.webp",
      alt: "",
      description: destination.summary || "",
      bestSeason: destination.bestSeason || "",
      spot: spot,
      accommodationCount: destination.accommodationCount,
      experienceCount: destination.experienceCount,
      href: Viajar.routes.destination(destination.slug)
    };
  }

  function mapService(card) {
    return {
      id: card.slug,
      uuid: card.id,
      target: card.target,
      slug: card.slug,
      name: card.name,
      summary: card.summary || "",
      image: card.coverImage || "assets/images/journey/map.webp",
      alt: card.coverAlt || "",
      destination: card.destination.slug,
      destinationName: card.destination.name,
      region: card.destination.regionCode,
      regionName: card.destination.regionName,
      categoryName: card.categoryName || "",
      category: card.categoryName ? Viajar.slugify(card.categoryName) : "",
      rating: card.ratingAvg || 0,
      ratingCount: card.ratingCount || 0,
      bookingCount: card.bookingCount || 0,
      priceCents: card.fromPriceCents,
      available: card.available,
      href: Viajar.routes.service(card)
    };
  }

  function categoriesOf(services, order) {
    const seen = new Map();
    services.forEach(function (service) {
      if (!service.category || seen.has(service.category)) return;
      const art = Viajar.categoryArt[service.category] || {};
      seen.set(service.category, {
        id: service.category,
        label: art.plural || service.categoryName,
        short: art.short || null,
        single: service.categoryName,
        icon: art.icon || "compass",
        ratio: art.ratio || "24 24",
        tone: art.tone || (seen.size % 2 ? "forest" : "clay"),
        sound: art.sound || null
      });
    });
    const list = Array.from(seen.values());
    if (!order) return list;
    return list.sort((first, second) => rank(order, first.id) - rank(order, second.id));
  }

  function rank(order, id) {
    const index = order.indexOf(id);
    return index < 0 ? order.length : index;
  }

  function monthName(iso) {
    return new Date(iso).toLocaleDateString("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" });
  }

  function mapSeason(season) {
    const promotion = season.promotions[0] || null;
    const label = season.label;
    const key = Viajar.normalizeText(label);
    const picks = Viajar.destinations.filter((destination) => Viajar.normalizeText(destination.bestSeason).startsWith(key));
    const art = Viajar.seasonArt[season.season] || {};
    return {
      id: season.season,
      label: label,
      promotion: promotion,
      title: promotion ? promotion.title : label + " no Paraná",
      text: promotion ? (promotion.coupon ? promotion.subtitle.split(/(?<=\.)\s+/)[0] : promotion.subtitle) : "",
      months: promotion ? "De " + monthName(promotion.startsAt) + " a " + monthName(promotion.endsAt) : "",
      coupon: promotion && promotion.coupon ? promotion.coupon : null,
      places: picks.slice(0, 3),
      mix: art.mix || { ambience: 1 }
    };
  }

  function apply(payload) {
    replace(Viajar.regions, payload.regions.map(mapRegion));
    replace(Viajar.destinations, payload.featuredDestinations.map(mapDestination));
    replace(Viajar.stays, payload.recommendedStays.map(mapService));
    replace(Viajar.experiences, payload.experiences.map(mapService));
    replace(Viajar.stayTypes, categoriesOf(Viajar.stays, preferredStayOrder));
    replace(Viajar.categories, categoriesOf(Viajar.experiences));
    replace(Viajar.seasons, payload.seasons.map(mapSeason));
    replace(Viajar.testimonials, payload.testimonials.slice());
    replace(Viajar.articles, payload.articles.slice());
    Viajar.stats = payload.stats || {};
    Viajar.activePromotion = payload.activePromotion || null;
    isReady = true;
    return payload;
  }

  function load() {
    if (pending) return pending;
    document.documentElement.classList.add("data-loading");
    document.documentElement.classList.remove("data-failed");
    pending = fetch(endpoint, { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("status " + response.status);
        return response.json();
      })
      .then(function (payload) {
        if (!payload || !Array.isArray(payload.regions)) throw new Error("payload");
        apply(payload);
        document.documentElement.classList.remove("data-loading");
        return payload;
      })
      .catch(function (error) {
        pending = null;
        document.documentElement.classList.remove("data-loading");
        document.documentElement.classList.add("data-failed");
        throw error;
      });
    return pending;
  }

  return { load: load, isReady: () => isReady };
})();
