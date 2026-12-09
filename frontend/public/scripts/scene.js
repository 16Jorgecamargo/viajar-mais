Viajar.scene = (function () {
  const motion = Viajar.motion;
  const stage = { width: 1500, height: 700 };
  const imagePath = "assets/images/";
  const layers = [
    { id: "vista", rect: [0, 45, 1500, 655], relief: .3, shadow: .3, data: true, intro: { start: .1, duration: 1.3, easing: "outQuint", y: 420 } },
    { id: "canopy", rect: [600, 5, 900, 464], relief: .22, shadow: .26, pivot: [.533, 1], sway: 2, swayPhase: 0, intro: { start: .7, duration: 1.7, easing: "outElastic", grow: true } }
  ];
  const light = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const uniformNames = ["stageSize", "rect", "pivot", "scale", "offset", "rotation", "bend", "colorMap", "dataMap", "light", "texel", "time", "opacity", "shadow", "relief", "hasData"];
  const gridColumns = 24;
  const gridRows = 12;
  let gl = null;
  let canvas = null;
  let uniforms = {};
  let vertexCount = 0;
  let frameId = 0;
  let isOnScreen = true;
  let isCovered = false;
  let isReady = false;
  let isStarted = false;
  let sources = null;
  let introStart = 0;

  function loadImage(name) {
    return Viajar.assets.url(imagePath + name).then((source) => new Promise(function (resolve, reject) {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = source;
    }));
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  function createProgram() {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, Viajar.sceneShaders.vertex));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, Viajar.sceneShaders.fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  }

  function createGrid(program) {
    const vertices = [];
    for (let row = 0; row < gridRows; row += 1) {
      for (let column = 0; column < gridColumns; column += 1) {
        const x0 = column / gridColumns;
        const x1 = (column + 1) / gridColumns;
        const y0 = row / gridRows;
        const y1 = (row + 1) / gridRows;
        vertices.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    }
    vertexCount = vertices.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  }

  function createTexture(image, premultiply) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }

  function setup(images, dataImage) {
    const program = createProgram();
    gl.useProgram(program);
    createGrid(program);
    uniformNames.forEach(function (name) {
      uniforms[name] = gl.getUniformLocation(program, name);
    });
    layers.forEach(function (layer, index) {
      layer.texture = createTexture(images[index], true);
      layer.texel = [1.5 / images[index].width, 1.5 / images[index].height];
    });
    gl.activeTexture(gl.TEXTURE1);
    createTexture(dataImage, false);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uniforms.colorMap, 0);
    gl.uniform1i(uniforms.dataMap, 1);
    gl.uniform2f(uniforms.stageSize, stage.width, stage.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const bounds = canvas.getBoundingClientRect();
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (!width || (canvas.width === width && canvas.height === height)) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }

  function layerState(layer, seconds, elapsed) {
    const state = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, bend: 0, opacity: 1 };
    if (layer.sway) state.bend = Math.sin(seconds * .7 + layer.swayPhase) * layer.sway;
    const intro = layer.intro;
    if (!intro) return state;
    const amount = motion.progress(elapsed, intro.start, intro.duration, motion.ease[intro.easing]);
    const left = 1 - amount;
    state.y += left * (intro.y || 0);
    if (intro.grow) {
      const started = elapsed > intro.start;
      state.scaleY = Math.max(.001, amount);
      state.scaleX = Math.max(.001, .55 + amount * .45);
      state.opacity = started ? 1 : 0;
    }
    return state;
  }

  function drawLayer(layer, state, shadow) {
    const pivot = layer.pivot || [.5, .5];
    const rect = layer.rect;
    gl.uniform4f(uniforms.rect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(uniforms.pivot, rect[0] + rect[2] * pivot[0], rect[1] + rect[3] * pivot[1]);
    gl.uniform2f(uniforms.scale, state.scaleX, state.scaleY);
    gl.uniform2f(uniforms.offset, state.x + (shadow ? -4 : 0), state.y + (shadow ? -5 : 0));
    gl.uniform1f(uniforms.rotation, state.rotation);
    gl.uniform1f(uniforms.bend, state.bend);
    gl.uniform1f(uniforms.opacity, state.opacity);
    gl.uniform1f(uniforms.shadow, shadow);
    gl.uniform1f(uniforms.relief, layer.relief);
    gl.uniform1f(uniforms.hasData, layer.data ? 1 : 0);
    gl.uniform2f(uniforms.texel, layer.texel[0], layer.texel[1]);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
  }

  function draw(timestamp) {
    frameId = 0;
    resize();
    const enabled = motion.isEnabled();
    const seconds = enabled ? timestamp / 1000 : 0;
    const elapsed = enabled ? (timestamp - introStart) / 1000 : 99;
    light.x += ((enabled ? light.targetX : 0) - light.x) * .035;
    light.y += ((enabled ? light.targetY : 0) - light.y) * .035;
    gl.uniform2f(uniforms.light, light.x, light.y);
    gl.uniform1f(uniforms.time, seconds);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    layers.forEach(function (layer) {
      const state = layerState(layer, seconds, elapsed);
      if (state.opacity <= 0) return;
      gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      if (layer.shadow) drawLayer(layer, state, layer.shadow);
      drawLayer(layer, state, 0);
    });
    if (enabled) schedule();
  }

  function schedule() {
    const isVisible = isReady && isStarted && isOnScreen && !isCovered && !document.hidden && canvas.clientWidth > 0;
    if (isVisible && !frameId) frameId = requestAnimationFrame(draw);
  }

  function recover() {
    try {
      setup(sources[0], sources[1]);
    } catch (error) {
      return;
    }
    isReady = true;
    canvas.width = 0;
    if (isStarted) canvas.classList.add("is-ready");
    schedule();
  }

  function watch() {
    canvas.addEventListener("webglcontextlost", function (event) {
      event.preventDefault();
      isReady = false;
      cancelAnimationFrame(frameId);
      frameId = 0;
      canvas.classList.remove("is-ready");
    });
    canvas.addEventListener("webglcontextrestored", recover);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("resize", schedule);
    motion.subscribe(schedule);
    new IntersectionObserver(function (entries) {
      isOnScreen = entries[0].isIntersecting;
      schedule();
    }).observe(canvas);
    window.addEventListener("pointermove", function (event) {
      light.targetX = event.clientX / window.innerWidth * 2 - 1;
      light.targetY = event.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () {
      light.targetX = 0;
      light.targetY = 0;
    });
  }

  function load(element) {
    canvas = element;
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return Promise.resolve(false);
    const colorImages = layers.map((layer) => loadImage("layer-" + layer.id + ".webp"));
    return Promise.all([Promise.all(colorImages), loadImage("layer-vista-data.png")]).then(function (results) {
      sources = results;
      watch();
      setup(sources[0], sources[1]);
      isReady = true;
      return true;
    }).catch(function () {
      canvas.hidden = true;
      return false;
    });
  }

  function start() {
    isStarted = true;
    introStart = performance.now();
    if (!isReady) return;
    canvas.classList.add("is-ready");
    schedule();
  }

  function setCovered(value) {
    if (isCovered === value) return;
    isCovered = value;
    schedule();
  }

  return { load: load, start: start, setCovered: setCovered };
})();
