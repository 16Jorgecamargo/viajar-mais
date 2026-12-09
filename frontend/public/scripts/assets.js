Viajar.assets = (function () {
  const isLocalFile = window.location.protocol === "file:";
  let bundle = null;

  function loadBundle() {
    if (bundle) return bundle;
    bundle = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = "scripts/localAssets.js";
      script.onload = () => resolve(Viajar.localAssets);
      script.onerror = reject;
      document.head.append(script);
    });
    return bundle;
  }

  function url(path) {
    return isLocalFile ? loadBundle().then((files) => files[path]) : Promise.resolve(path);
  }

  return { isLocalFile: isLocalFile, url: url };
})();
