Viajar.storage = (function () {
  const prefix = "viajar:";
  const listeners = [];

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(prefix + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
      listeners.forEach((listener) => listener(key));
      return true;
    } catch (error) {
      return false;
    }
  }

  function readSession(key) {
    try {
      return sessionStorage.getItem(prefix + key);
    } catch (error) {
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      sessionStorage.setItem(prefix + key, value);
    } catch (error) {
      return;
    }
  }

  ["favorites", "itineraries", "notificationsRead", "partnerDraft", "newsletterEmail", "itineraryDownloaded", "postcard", "tastes"].forEach(function (key) {
    try {
      localStorage.removeItem(prefix + key);
    } catch (error) {
      return;
    }
  });

  return {
    read: read,
    write: write,
    readSession: readSession,
    writeSession: writeSession,
    subscribe: (listener) => listeners.push(listener)
  };
})();
