Viajar.paperCanvas = (function () {
  const motion = Viajar.motion;

  function loadImage(path) {
    return new Promise(function (resolve) {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = path;
    });
  }

  function createCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
  }

  function createStage(canvas, options) {
    const context = canvas.getContext("2d");
    const stage = { width: 0, height: 0, frameId: 0, isOnScreen: false, isBuilt: false, lastTime: 0 };

    function resize() {
      const density = Math.min(1.5, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return false;
      const pixelWidth = Math.round(width * density);
      const pixelHeight = Math.round(height * density);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        stage.isBuilt = false;
      }
      stage.width = width;
      stage.height = height;
      context.setTransform(density, 0, 0, density, 0, 0);
      return true;
    }

    function frame(time) {
      stage.frameId = 0;
      if (!resize()) return;
      if (!stage.isBuilt) {
        options.build(stage.width, stage.height);
        stage.isBuilt = true;
      }
      const delta = Math.min(.05, (time - stage.lastTime) / 1000);
      stage.lastTime = time;
      context.clearRect(0, 0, stage.width, stage.height);
      options.draw(context, stage.width, stage.height, motion.isEnabled() ? time / 1000 : 0, delta);
      if (motion.isEnabled()) request();
    }

    function request() {
      if (!stage.frameId && stage.isOnScreen && !document.hidden) stage.frameId = requestAnimationFrame(frame);
    }

    stage.redraw = function () {
      stage.isBuilt = false;
      request();
    };
    stage.request = request;
    new IntersectionObserver(function (entries) {
      stage.isOnScreen = entries[0].isIntersecting;
      request();
    }, { rootMargin: "20% 0px" }).observe(canvas);
    document.addEventListener("visibilitychange", request);
    window.addEventListener("resize", request);
    motion.subscribe(request);
    return stage;
  }

  return {
    loadImage: loadImage,
    createCanvas: createCanvas,
    createStage: createStage
  };
})();
