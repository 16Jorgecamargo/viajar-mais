Viajar.session = (function () {
  const api = "/api/v1";
  const listeners = [];
  const favorites = { accommodation: new Set(), experience: new Set() };
  let user = null;
  let loaded = null;
  const busy = new Set();

  function request(path, options) {
    return fetch(api + path, Object.assign({ credentials: "same-origin", headers: { Accept: "application/json", "Content-Type": "application/json" } }, options));
  }

  function readError(response) {
    return response.json().then((body) => (body && body.error && body.error.message) || "", () => "");
  }

  function fetchMe() {
    return request("/auth/me").then(function (response) {
      if (response.status === 401) {
        return request("/auth/refresh", { method: "POST" }).then(function (refreshed) {
          if (!refreshed.ok) return null;
          return request("/auth/me").then((again) => again.ok ? again.json() : null);
        });
      }
      return response.ok ? response.json() : null;
    }).then((body) => body && body.user ? body.user : null).catch(() => null);
  }

  function loadFavorites() {
    if (!user) return Promise.resolve();
    return request("/favorites/ids").then((response) => response.ok ? response.json() : null).then(function (body) {
      if (!body) return;
      favorites.accommodation = new Set(body.accommodationIds || []);
      favorites.experience = new Set(body.experienceIds || []);
    }).catch(() => undefined);
  }

  function notify() {
    listeners.forEach((listener) => listener(user));
    syncFavoriteButtons();
  }

  function load() {
    if (!loaded) {
      loaded = fetchMe().then(function (found) {
        user = found;
        return loadFavorites();
      }).then(function () {
        notify();
        return user;
      });
    }
    return loaded;
  }

  function home() {
    if (!user) return Viajar.routes.login();
    if (user.roles.includes("admin")) return "/admin";
    if (user.roles.includes("lodging_owner") || user.roles.includes("experience_provider")) return "/parceiro";
    return Viajar.routes.account();
  }

  function isFavorite(target, id) {
    return Boolean(favorites[target] && favorites[target].has(id));
  }

  function syncFavoriteButtons() {
    document.querySelectorAll("[data-favorite-id]").forEach(function (button) {
      const on = isFavorite(button.dataset.favoriteTarget, button.dataset.favoriteId);
      button.setAttribute("aria-pressed", String(on));
      const label = button.dataset.favoriteName;
      if (label) button.setAttribute("aria-label", (on ? "Remover dos favoritos: " : "Favoritar ") + label);
    });
  }

  function toggleFavorite(service, button) {
    if (!user) {
      Viajar.ui.showToast("Entre na sua conta para guardar favoritos.");
      Viajar.go(Viajar.routes.login("/"));
      return Promise.resolve(false);
    }
    const key = service.target + ":" + service.uuid;
    if (busy.has(key)) return Promise.resolve(false);
    busy.add(key);
    const isOn = isFavorite(service.target, service.uuid);
    const call = isOn
      ? request("/favorites/" + service.target + "/" + encodeURIComponent(service.uuid), { method: "DELETE" })
      : request("/favorites", { method: "POST", body: JSON.stringify({ target: service.target, id: service.uuid }) });
    if (button) button.setAttribute("aria-busy", "true");
    return call.then(function (response) {
      if (!response.ok) {
        return readError(response).then(function (message) {
          Viajar.sound.play("error");
          Viajar.ui.showToast(message || (response.status === 403 ? "Favoritos são da conta de turista." : "Não foi possível salvar o favorito. Tente de novo."));
          return false;
        });
      }
      if (isOn) favorites[service.target].delete(service.uuid);
      else favorites[service.target].add(service.uuid);
      syncFavoriteButtons();
      listeners.forEach((listener) => listener(user));
      if (!isOn && button) Viajar.interactions.burst(button, 14, 46);
      Viajar.sound.play("favorite", { rate: isOn ? .72 : 1, gain: isOn ? .7 : 1 });
      Viajar.ui.showToast(isOn ? service.name + " saiu dos favoritos." : service.name + " foi para os seus favoritos.");
      return true;
    }).catch(function () {
      Viajar.sound.play("error");
      Viajar.ui.showToast("Sem conexão com o servidor. Tente de novo.");
      return false;
    }).finally(function () {
      busy.delete(key);
      if (button) button.removeAttribute("aria-busy");
    });
  }

  function favoriteButton(service, className) {
    const button = Viajar.ui.createElement("button", {
      class: className || "favorite-button",
      type: "button",
      "data-favorite-id": service.uuid,
      "data-favorite-target": service.target,
      "data-favorite-name": service.name,
      "aria-pressed": String(isFavorite(service.target, service.uuid)),
      "aria-label": "Favoritar " + service.name
    }, [Viajar.ui.createIcon("heart")]);
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      toggleFavorite(service, button);
    });
    return button;
  }

  return {
    load: load,
    user: () => user,
    home: home,
    isFavorite: isFavorite,
    favoriteCount: () => favorites.accommodation.size + favorites.experience.size,
    toggleFavorite: toggleFavorite,
    favoriteButton: favoriteButton,
    syncFavoriteButtons: syncFavoriteButtons,
    request: request,
    readError: readError,
    subscribe: (listener) => listeners.push(listener)
  };
})();
