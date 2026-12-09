window.Deck = window.Deck || {};

Deck.effects = (function () {
  const spring = "linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)";
  const bounce = "linear(0, .004, .016, .035, .063, .098, .141 13.6%, .25, .391, .563, .765, 1, .891 40.9%, .848, .813, .785, .766, .754, .75, .754, .766, .785, .813, .848, .891 68.2%, 1 72.7%, .973, .953, .941, .938, .941, .953, .973, 1, .988, .984, .988, 1)";
  const smooth = "cubic-bezier(.16, 1, .3, 1)";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  const library = {
    sunrise: { frames: [{ translate: "0 520px", opacity: 0 }, { opacity: 1, offset: .3 }, { translate: "0 0", opacity: 1 }], duration: 2200, easing: smooth },
    sunset: { frames: [{ translate: "0 -260px", opacity: 0 }, { opacity: 1, offset: .25 }, { translate: "0 0", opacity: 1 }], duration: 2600, easing: smooth },
    cloud: { frames: [{ opacity: 0, translate: "150px 0" }, { opacity: 1, translate: "0 0" }], duration: 1500, easing: smooth },
    hill: { frames: [{ translate: "0 760px" }, { translate: "0 0" }], duration: 1250, easing: smooth },
    sprout: { frames: [{ scale: ".2", rotate: "-38deg", opacity: 0 }, { opacity: 1, offset: .2 }, { scale: "1", rotate: "0deg", opacity: 1 }], duration: 1300, easing: spring },
    sproutRight: { frames: [{ scale: ".3", rotate: "34deg", opacity: 0 }, { opacity: 1, offset: .2 }, { scale: "1", rotate: "0deg", opacity: 1 }], duration: 1400, easing: spring },
    bloom: { frames: [{ scale: "0", rotate: "-30deg" }, { scale: "1", rotate: "0deg" }], duration: 1300, easing: spring },
    drop: { frames: [{ opacity: 0, translate: "0 -140px" }, { opacity: 1, offset: .3 }, { opacity: 1, translate: "0 0" }], duration: 900, easing: spring },
    letter: { frames: [{ opacity: 0, translate: "0 .75em", rotate: "14deg" }, { opacity: 1, offset: .35 }, { opacity: 1, translate: "0 0", rotate: "0deg" }], duration: 950, easing: spring },
    rise: { frames: [{ opacity: 0, translate: "0 40px" }, { opacity: 1, translate: "0 0" }], duration: 750, easing: smooth },
    pop: { frames: [{ opacity: 0, scale: ".2" }, { opacity: 1, offset: .25 }, { opacity: 1, scale: "1" }], duration: 900, easing: spring },
    unfold: { frames: [{ opacity: 0, transform: "perspective(1800px) rotateX(-84deg)" }, { opacity: 1, offset: .2 }, { opacity: 1, transform: "perspective(1800px) rotateX(0deg)" }], duration: 1150, easing: spring },
    hang: { frames: [{ transform: "translateY(-1100px) rotate(-8deg)" }, { transform: "translateY(0) rotate(6deg)", offset: .55 }, { transform: "rotate(-3.5deg)", offset: .72 }, { transform: "rotate(1.6deg)", offset: .86 }, { transform: "rotate(0deg)" }], duration: 1900, easing: "cubic-bezier(.3, .7, .3, 1)" },
    toss: { frames: [{ opacity: 0, transform: "translate(-260px, -420px) rotate(-28deg) scale(1.2)" }, { opacity: 1, offset: .25 }, { opacity: 1, transform: "none" }], duration: 1100, easing: spring },
    pin: { frames: [{ opacity: 0, transform: "translateY(-260px) scale(.6)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "none" }], duration: 900, easing: bounce },
    stamp: { frames: [{ opacity: 0, transform: "scale(2.6) rotate(-14deg)" }, { opacity: 1, transform: "scale(.94) rotate(2deg)", offset: .55 }, { opacity: 1, transform: "none" }], duration: 620, easing: "cubic-bezier(.5, 0, .2, 1)" },
    seal: { frames: [{ opacity: 0, transform: "translateX(-80px) scale(.9)" }, { opacity: 1, transform: "none" }], duration: 800, easing: spring },
    deal: { frames: [{ opacity: 0, transform: "translateY(700px) rotate(0deg)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "none" }], duration: 1300, easing: spring },
    spinIn: { frames: [{ opacity: 0, transform: "rotate(-200deg) scale(.4)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "none" }], duration: 1800, easing: spring },
    write: { frames: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], duration: 900, easing: "cubic-bezier(.6, 0, .4, 1)" },
    draw: { duration: 900, easing: "cubic-bezier(.6, 0, .3, 1)" },
    grow: { frames: [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], duration: 1100, easing: smooth },
    msgRight: { frames: [{ clipPath: "inset(0 100% 0 0)", opacity: 0 }, { opacity: 1, offset: .1 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], duration: 800, easing: "cubic-bezier(.6, 0, .3, 1)" },
    msgLeft: { frames: [{ clipPath: "inset(0 0 0 100%)", opacity: 0 }, { opacity: 1, offset: .1 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], duration: 800, easing: "cubic-bezier(.6, 0, .3, 1)" },
    trainIn: { frames: [{ transform: "translateX(-1500px)" }, { transform: "translateX(0)" }], duration: 3200, easing: "cubic-bezier(.2, .7, .3, 1)" }
  };

  function isEnabled() {
    return !reduce.matches;
  }

  function drawFrames(element) {
    const path = element.tagName.toLowerCase() === "path" ? element : element.querySelector("path");
    const length = path.getTotalLength();
    path.style.strokeDasharray = length + " " + length;
    return { target: path, frames: [{ strokeDashoffset: length }, { strokeDashoffset: 0 }] };
  }

  function play(element, name, delay, fill, duration) {
    const effect = library[name];
    if (!effect) return null;
    if (!isEnabled()) return null;
    let target = element;
    let frames = effect.frames;
    if (name === "draw") {
      const drawn = drawFrames(element);
      target = drawn.target;
      frames = drawn.frames;
    }
    return target.animate(frames, { duration: duration || effect.duration, easing: effect.easing, delay: delay || 0, fill: fill || "backwards" });
  }

  function reveal(element, name, delay) {
    element.style.opacity = "1";
    const animation = play(element, name, delay, "both");
    return animation;
  }

  function split(element) {
    if (element.dataset.ready) return;
    element.dataset.ready = "true";
    element.setAttribute("aria-label", element.textContent.replace(/\s+/g, " ").trim());
    const words = element.textContent.trim().split(/\s+/);
    element.textContent = "";
    words.forEach(function (word, wordIndex) {
      const holder = document.createElement("span");
      holder.className = "split-word";
      holder.setAttribute("aria-hidden", "true");
      Array.from(word).forEach(function (character) {
        const letter = document.createElement("span");
        letter.className = "split-letter";
        letter.textContent = character;
        holder.append(letter);
      });
      element.append(holder);
      if (wordIndex < words.length - 1) element.append(" ");
    });
  }

  function cancelAll(root) {
    root.getAnimations({ subtree: true }).forEach(function (animation) {
      if (animation instanceof CSSAnimation || animation instanceof CSSTransition) return;
      animation.cancel();
    });
  }

  return { play: play, reveal: reveal, split: split, cancelAll: cancelAll, isEnabled: isEnabled, spring: spring, smooth: smooth };
})();
