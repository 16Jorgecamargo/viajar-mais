Viajar.journeyBenefits = (function () {
  function fill() {
    const stats = Viajar.stats;
    const values = {
      stays: stats.publishedAccommodations ? Viajar.plural(stats.publishedAccommodations, "hospedagem publicada", "hospedagens publicadas") : "",
      experiences: stats.publishedExperiences ? Viajar.plural(stats.publishedExperiences, "experiência local", "experiências locais") : "",
      destinations: stats.publishedDestinations ? Viajar.plural(stats.publishedDestinations, "destino com página própria", "destinos com página própria") : ""
    };
    document.querySelectorAll("[data-stat]").forEach(function (element) {
      const text = values[element.dataset.stat];
      if (text) element.textContent = text;
    });
  }

  return { fill: fill };
})();
