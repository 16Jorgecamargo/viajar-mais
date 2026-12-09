Viajar.journeyStories = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const tilts = [-2.6, 1.8, -1.2];
  let cards = [];

  function dateText(iso) {
    return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  }

  function buildCard(article, index) {
    const link = ui.createElement("a", { class: "story-card", href: Viajar.routes.article(article.slug) }, [
      ui.createElement("img", { class: "story-pin", src: "assets/images/journey/pin.webp", alt: "", width: 92, height: 113 }),
      ui.createElement("span", { class: "story-media" }, [ui.createElement("img", { src: article.coverImage || "assets/images/journey/map.webp", alt: article.coverAlt || "", width: 704, height: 332, loading: "lazy" })]),
      ui.createElement("span", { class: "story-meta", text: [dateText(article.publishedAt), article.destination ? article.destination.name : ""].filter(Boolean).join(" · ") }),
      ui.createElement("span", { class: "story-title", text: article.title }),
      ui.createElement("span", { class: "story-excerpt", text: article.excerpt }),
      ui.createElement("span", { class: "story-more" }, [ui.createElement("span", { text: "Ler o texto" }), ui.createIcon("arrow")])
    ]);
    const element = ui.createElement("li", { class: "story" }, [link]);
    element.style.setProperty("--tilt", tilts[index % tilts.length] + "deg");
    return element;
  }

  function settle(value, previous) {
    cards.forEach(function (card, index) {
      if (scroll.isFlat()) {
        card.style.transform = "";
        return;
      }
      const amount = Viajar.motion.ease.outCubic(scroll.range(value, .08 + index * .07, .42 + index * .07));
      card.style.transform = `translate3d(0, ${((1 - amount) * 9).toFixed(2)}rem, 0) rotate(${((1 - amount) * (index - 1) * 6).toFixed(2)}deg)`;
      card.style.opacity = scroll.range(amount, 0, .35).toFixed(2);
      if (scroll.crossed(previous, value, .2 + index * .07) > 0) scroll.cue("journey/pin", { rate: .94 + index * .06, gain: .7, pan: index * .4 - .4 }, 80);
    });
  }

  function init() {
    const list = ui.byId("storyList");
    const articles = Viajar.articles.slice(0, 3);
    if (!articles.length) {
      ui.byId("storiesEmpty").hidden = false;
      return;
    }
    cards = articles.map(buildCard);
    list.replaceChildren(...cards);
    scroll.track(ui.byId("stories"), { mode: "enter", span: 1.4, beats: ["center"], dwell: 380, update: settle });
  }

  return { init: init };
})();
