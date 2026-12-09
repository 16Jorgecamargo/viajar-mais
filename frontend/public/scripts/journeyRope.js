Viajar.journeyRope = (function () {
  const namespace = "http://www.w3.org/2000/svg";
  const tagRatio = 1046 / 840;
  const hookX = .712;
  const hookY = .088;
  const strands = ["edge", "core", "twist"];

  function createStrands(svg) {
    return strands.map(function (name) {
      const path = document.createElementNS(namespace, "path");
      path.setAttribute("class", "rope-" + name);
      svg.append(path);
      return path;
    });
  }

  function createLayer(rack, name) {
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", "rope-layer " + name);
    svg.setAttribute("aria-hidden", "true");
    rack.append(svg);
    return createStrands(svg);
  }

  function round(value) {
    return value.toFixed(1);
  }

  function controlOf(from, to) {
    return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + Math.min(14, Math.abs(to.x - from.x) * .035) };
  }

  function pointOn(from, to, t) {
    const control = controlOf(from, to);
    const inverse = 1 - t;
    return {
      x: inverse * inverse * from.x + 2 * inverse * t * control.x + t * t * to.x,
      y: inverse * inverse * from.y + 2 * inverse * t * control.y + t * t * to.y
    };
  }

  function create(rack, elements) {
    const back = createLayer(rack, "rope-back");
    elements.forEach((element) => rack.append(element));
    const front = createLayer(rack, "rope-front");
    let size = { width: 0, tag: 0, height: 0, sag: 0, start: 0, finish: 0 };

    function measure() {
      const style = getComputedStyle(rack);
      const width = rack.clientWidth;
      const scale = parseFloat(style.getPropertyValue("--tag-scale")) || 1.18;
      const tag = width / elements.length * scale;
      size = {
        width: width,
        tag: tag,
        height: tag * tagRatio,
        sag: width * (parseFloat(style.getPropertyValue("--rope-sag")) || .05),
        start: -rack.offsetLeft - 60,
        finish: rack.offsetParent ? rack.offsetParent.clientWidth - rack.offsetLeft + 60 : width * 1.2
      };
      elements.forEach(function (element) {
        element.style.width = round(tag) + "px";
      });
      rack.style.height = round(tag * (tagRatio + .25) + size.sag) + "px";
    }

    function slotX(index) {
      const slot = size.width / elements.length;
      return slot * index - (size.tag - slot) * .42 + size.tag * hookX;
    }

    function restY(x) {
      const t = (x - size.start) / (size.finish - size.start);
      return size.tag * .12 + size.sag * 4 * t * (1 - t);
    }

    function draw(offset, tags) {
      const anchors = tags.map(function (tag, index) {
        const x = slotX(index) + (tag.slide - 1) * (slotX(index) + size.tag * 1.6);
        return { x: x, y: restY(x) + offset + tag.pull * size.tag * .13, index: index };
      });
      anchors.forEach(function (anchor) {
        const element = elements[anchor.index];
        element.style.transform = "translate(" + round(anchor.x - size.tag * hookX) + "px," + round(anchor.y - size.height * hookY) + "px)";
      });
      const path = [{ x: size.start, y: restY(size.start) + offset }]
        .concat(anchors.filter((anchor) => anchor.x > size.start + 4).sort((one, other) => one.x - other.x))
        .concat([{ x: size.finish, y: restY(size.finish) + offset }]);
      let line = "M" + round(path[0].x) + " " + round(path[0].y);
      let bits = "";
      for (let index = 0; index < path.length - 1; index += 1) {
        const from = path[index];
        const to = path[index + 1];
        const control = controlOf(from, to);
        line += "Q" + round(control.x) + " " + round(control.y) + " " + round(to.x) + " " + round(to.y);
        if (from.index === undefined) continue;
        const reach = Math.max(1, to.x - from.x);
        for (let step = 0; step <= 4; step += 1) {
          const point = pointOn(from, to, Math.min(1, size.tag * (.012 + step * .03) / reach));
          bits += (step ? "L" : "M") + round(point.x) + " " + round(point.y);
        }
      }
      back.forEach((node) => node.setAttribute("d", line));
      front.forEach((node) => node.setAttribute("d", bits));
    }

    return { measure: measure, draw: draw };
  }

  return { create: create };
})();
