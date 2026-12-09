Viajar.journeyPostcard = (function () {
  const scroll = Viajar.scroll;
  const ui = Viajar.ui;
  const motion = Viajar.motion;
  const narrowQuery = window.matchMedia("(max-width: 1180px)");
  const flip = motion.createSpring(46, 8.5);
  const tiltX = motion.createSpring(60, 9);
  const tiltY = motion.createSpring(60, 9);
  const fallbackImage = "assets/images/journey/photo-falls.webp";
  let choices = [];
  let card;
  let front;
  let back;
  let item;
  let selected = null;
  let side = 0;
  let arrival = 0;
  let frameId = 0;
  let lastTime = 0;
  let hasTouched = false;

  function isBack() {
    return Math.abs(side) % 2 === 1;
  }

  function paint() {
    const left = 1 - arrival;
    const angle = flip.value + tiltY.value;
    const isFront = Math.cos(angle * Math.PI / 180) >= 0;
    front.style.visibility = isFront ? "visible" : "hidden";
    back.style.visibility = isFront ? "hidden" : "visible";
    card.style.transform = `translate3d(${(left * (narrowQuery.matches ? 14 : 34)).toFixed(2)}rem, ${(left * 14).toFixed(2)}rem, 0) rotateX(${tiltX.value.toFixed(2)}deg) rotateY(${angle.toFixed(2)}deg) rotateZ(${(left * 13 - 2).toFixed(2)}deg)`;
  }

  function animate(time) {
    frameId = 0;
    const delta = Math.min(.03, Math.max(.004, (time - lastTime) / 1000));
    lastTime = time;
    [flip, tiltX, tiltY].forEach((spring) => spring.step(delta));
    paint();
    const isMoving = [flip, tiltX, tiltY].some((spring) => Math.abs(spring.target - spring.value) > .02 || Math.abs(spring.velocity) > .05);
    if (isMoving) run();
  }

  function run() {
    if (!motion.isEnabled()) {
      [flip, tiltX, tiltY].forEach(function (spring) {
        spring.value = spring.target;
        spring.velocity = 0;
      });
      paint();
      return;
    }
    if (!frameId) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(animate);
    }
  }

  function turn(next, isQuiet) {
    if (next === side) return;
    side = next;
    flip.target = side * 180;
    if (!isQuiet) Viajar.sound.play("journey/page", { rate: 1.1 });
    ui.byId("postcardFlip").querySelector("span").textContent = isBack() ? "Ver a frente" : "Virar cartão";
    run();
  }

  function showBack() {
    if (!isBack()) turn(side + 1);
  }

  function showFront() {
    if (isBack()) turn(side + 1);
  }

  function imageFor(testimonial) {
    const list = testimonial.target === "experience" ? Viajar.experiences : Viajar.stays;
    const match = list.find((service) => service.slug === testimonial.listingSlug);
    return match ? match.image : fallbackImage;
  }

  function hrefFor(testimonial) {
    return testimonial.target === "experience" ? Viajar.routes.experience(testimonial.listingSlug) : Viajar.routes.stay(testimonial.listingSlug);
  }

  function author(testimonial) {
    return testimonial.authorCity ? testimonial.authorFirstName + ", de " + testimonial.authorCity : testimonial.authorFirstName;
  }

  function paintStars(value) {
    const note = ui.byId("postcardStars");
    note.setAttribute("aria-label", "Nota " + value + " de 5");
    Array.from(note.children).forEach((star, index) => star.classList.toggle("is-on", index < value));
  }

  function sync() {
    const testimonial = selected.testimonial;
    ui.byId("postcardImage").src = selected.image;
    ui.byId("postcardGreeting").textContent = testimonial.title || testimonial.listingName;
    ui.byId("postcardText").textContent = "“" + testimonial.comment + "”";
    ui.byId("postcardToText").textContent = testimonial.listingName;
    ui.byId("postcardFromText").textContent = author(testimonial);
    ui.byId("postcardListing").href = selected.href;
    ui.byId("postcardListing").querySelector("span").textContent = testimonial.target === "experience" ? "Ver a experiência" : "Ver a hospedagem";
    paintStars(testimonial.rating);
    ui.byId("postcardSeal").classList.add("is-pressed");
    ui.byId("postcardQuote").textContent = "“" + testimonial.comment + "” — " + author(testimonial) + ", sobre " + testimonial.listingName + ".";
  }

  function press() {
    motion.play(ui.byId("postcardSeal"), [
      { transform: "scale(2.6)", opacity: 0 },
      { transform: "scale(.94)", opacity: 1, offset: .62 },
      { transform: "scale(1)", opacity: 1 }
    ], { duration: 260, easing: "cubic-bezier(.5, 0, .9, .6)" });
    if (motion.isEnabled()) tiltX.velocity += 46;
    run();
  }

  function choose(choice, isQuiet) {
    selected = choice;
    sync();
    document.querySelectorAll('[name="postcardImage"]').forEach((input) => { input.checked = input.value === choice.id; });
    if (isQuiet) return;
    showFront();
    Viajar.sound.play("flick");
    motion.play(ui.byId("postcardImage"), [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 620, easing: Viajar.intro.smooth });
  }

  function buildStars() {
    for (let value = 1; value <= 5; value += 1) ui.byId("postcardStars").append(ui.createIcon("star", "0 0 24 24"));
    ui.byId("postcardStars").setAttribute("role", "img");
  }

  function demonstrate(value) {
    if (hasTouched) return;
    const wantsBack = value > .36 && value < .86;
    if (wantsBack === isBack()) return;
    turn(side + 1, true);
    scroll.cue("journey/page", { rate: 1.1, pan: .3 }, 300);
    if (wantsBack) {
      scroll.cue("stamp", { delay: .16, pan: .3 }, 400);
      press();
    }
  }

  function touch() {
    hasTouched = true;
  }

  function update(value, previous, item) {
    const isHeld = item.isHeld;
    arrival = scroll.isFlat() ? 1 : isHeld ? scroll.smooth(scroll.range(value, -.12, .2)) : scroll.smooth(scroll.range(value, .12, .46));
    if (!scroll.isFlat()) {
      if (scroll.crossed(previous, value, isHeld ? .03 : .2) > 0) scroll.cue("journey/sheet", { pan: .4 }, 900);
      if (scroll.crossed(previous, value, isHeld ? .18 : .42) > 0) scroll.cue("close", { pan: .3 }, 900);
    }
    if (isHeld) demonstrate(value);
    if (!frameId) paint();
  }

  function buildChoices() {
    choices.forEach(function (choice) {
      const input = ui.createElement("input", { type: "radio", name: "postcardImage", value: choice.id, "aria-label": choice.testimonial.listingName + ", por " + choice.testimonial.authorFirstName });
      input.addEventListener("change", () => choose(choice));
      ui.byId("postcardChoices").append(ui.createElement("label", { class: "postcard-choice" }, [input, ui.createElement("img", { src: choice.image, alt: "", width: 642, height: 302 })]));
    });
  }

  function bindTilt() {
    const table = document.querySelector(".postcard-table");
    table.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch" || !motion.isEnabled()) return;
      const rect = table.getBoundingClientRect();
      tiltY.target = ((event.clientX - rect.left) / rect.width - .5) * 16;
      tiltX.target = ((event.clientY - rect.top) / rect.height - .5) * -12;
      run();
    }, { passive: true });
    table.addEventListener("pointerleave", function () {
      tiltX.target = 0;
      tiltY.target = 0;
      run();
    });
    card.addEventListener("click", () => turn(side + 1));
  }

  function init() {
    card = ui.byId("postcardCard");
    front = card.querySelector(".postcard-front");
    back = card.querySelector(".postcard-back");
    choices = Viajar.testimonials.map((testimonial) => ({ id: testimonial.id, testimonial: testimonial, image: imageFor(testimonial), href: hrefFor(testimonial) }));
    if (!choices.length) {
      ui.byId("postcardEmpty").hidden = false;
      ui.byId("postcardHold").classList.add("is-empty");
      return;
    }
    buildChoices();
    buildStars();
    choose(choices[0], true);
    bindTilt();
    ui.byId("postcardFlip").addEventListener("click", () => turn(side + 1));
    item = scroll.track(ui.byId("postcard"), { mode: "hold", wrap: ui.byId("postcardHold"), flatValue: 1, dwell: 320, beats: [.22, .68, 1], update: update });
    ["pointerdown", "focusin"].forEach((name) => ui.byId("postcardForm").addEventListener(name, touch));
    card.addEventListener("pointerdown", touch);
  }

  return { init: init };
})();
