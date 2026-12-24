/* Landing page: the lights, the clock, the sheets, and one ghost that falls through the house as you scroll. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = Boo.calm, root = document.documentElement;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (!calm) root.classList.add("pin");
  Boo.mount();

  /* ---------- your ghost ---------- */
  const me = $(".me"), body = $(".me > div");
  let colour = "#FFFFFF";
  const boo = new Boo(body, { face: "oh", hat: "cap", look: [.1, -.8] });
  const pos = { x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0 }; let raf = 0, last = 0;
  // change where the ghost lives, then let it travel from where it was
  function moveTo(change) {
    const a = body.getBoundingClientRect(); change(); me.style.transform = "none"; const b = body.getBoundingClientRect();
    if (calm || !a.width || !b.width) return;
    pos.x = a.left - b.left; pos.y = a.top - b.top; pos.s = a.width / b.width; if (!raf) { last = performance.now(); raf = requestAnimationFrame(fly); } paint();
  }
  const paint = () => { me.style.transform = Math.abs(pos.x) + Math.abs(pos.y) < .1 && Math.abs(pos.s - 1) < .002 ? "none" : `translate(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px) scale(${pos.s.toFixed(3)})`; };
  function fly(t) {
    const dt = Math.min(.4, (t - last) / 1000 || .016), n = Math.ceil(dt / .017); last = t; const k = 58, c = 12.5;
    for (let i = 0; i < n; i++) for (const [p, v, to] of [["x", "vx", 0], ["y", "vy", 0], ["s", "vs", 1]]) { pos[v] += (-k * (pos[p] - to) - c * pos[v]) * dt / n; pos[p] += pos[v] * dt / n; }
    const w = innerWidth; boo.drag(clamp(pos.vx / 600, -1, 1), clamp(pos.vy / 900, -1, 1)); me.classList.toggle("moving", Math.abs(pos.vy) > 260 && w > 0); paint();
    if (Math.abs(pos.x) + Math.abs(pos.y) < .4 && Math.abs(pos.vx) + Math.abs(pos.vy) < 6 && Math.abs(pos.s - 1) < .004) { pos.x = pos.y = pos.vx = pos.vy = pos.vs = 0; pos.s = 1; paint(); boo.drag(0, 0); raf = 0; return; }
    raf = requestAnimationFrame(fly);
  }
  body.addEventListener("click", () => { const m = boo.mood; boo.face("laugh").hop(); setTimeout(() => boo.face(m === "laugh" ? "happy" : m), 1100); });
  if (matchMedia("(hover: hover)").matches && !calm) addEventListener("pointermove", (e) => { if (!raf) boo.lookAt(e.clientX, e.clientY); }, { passive: true });

  /* ---------- how the ghost behaves in each room ---------- */
  const act = {
    hero: () => boo.hat("cap").hold().pose("down").face("oh").look(.1, -.8),
    attic: () => boo.hat("cap").hold().pose("hold").face("oh").look(0, -1),
    dressing: () => { boo.hat().hold().pose("wave").face("happy").look(1, .1); boo.wave(); },
    stairs: () => boo.hat().hold("candle").pose("candle").face("shy").look(-.6, .4),
    hall: () => boo.hat().hold().pose("hold").face("calm").look(0, 0),
    fireside: () => boo.hat().hold("cup").pose("cup").face("happy").look(.9, 0),
    porch: () => { boo.hat().hold("key").pose("wave").face("happy").look(-.7, -.1); boo.wave(); },
  };
  const tones = { hero: "", attic: "var(--ink)", dressing: "var(--ink)", stairs: "var(--ink)", hall: "var(--ink)", fireside: "var(--pale)", porch: "" };
  const rooms = $$("[data-room]"); let now = "";
  function enter(name) {
    if (name === now) return; now = name;
    const room = $(`[data-room="${name}"]`);
    moveTo(() => { rooms.forEach((r) => r.classList.toggle("now", r === room)); $(`[data-perch="${name}"]`).append(me); });
    root.style.setProperty("--tone", tones[name] || "var(--txt)"); if (calm) root.classList.toggle("past", name !== "hero"); root.classList.toggle("home", name === "porch");
    act[name](); if (!room.classList.contains("lit")) { room.classList.add("lit"); if (first[name] && (calm || name !== "attic")) first[name](); }
    rooms.forEach((r) => r.classList.toggle("away", r !== room));
  }

  /* ---------- scrolling ---------- */
  const opening = $(".opening"), attic = $(".attic"), hero = $(".hero"), box = $(".house-box"), climb = $(".climb"), heroCopy = $(".hero-copy"), topBar = $(".top"), inner = $(".attic .inner");
  let rang = false, gable, vw, vh, step = -1, queued = false;
  function measure() { vw = root.clientWidth; vh = calm ? innerHeight : $(".stage").clientHeight; box.style.transform = ""; const b = box.getBoundingClientRect(), h = hero.getBoundingClientRect(), k = b.width / 375, X = (x) => b.left - h.left + x * k, Y = (y) => b.top - h.top + (y + 50) * k; gable = { o: [X(188), Y(170)], p: [[188, 26], [30, 236], [346, 236]].map(([x, y]) => [X(x), Y(y)]) }; box.style.transformOrigin = `${188 / 3.75}% ${220 / 7.2}%`; }
  function scroll() {
    queued = false; let name = "hero";
    if (!calm) {
      // the roof keeps pace with your finger from the first pixel, and the page takes over the moment the attic is open
      const gone = Math.max(0, -opening.getBoundingClientRect().top), e = clamp(gone / (opening.offsetHeight - vh)), q = e * (1.3 - .3 * e), z = 1 + q * 1.5, up = Math.min(gone, opening.offsetHeight - vh) * .55;
      const o = [gable.o[0], gable.o[1] - up], end = [[vw / 2, -vh * 1.15], [vw / 2 - vw * 1.45, vh * 1.03], [vw / 2 + vw * 1.45, vh * 1.03]];
      const tri = gable.p.map((g, i) => [0, 1].map((a) => mix(o[a] + (g[a] - gable.o[a]) * z, end[i][a], q ** 1.5)));
      box.style.transform = e > 0 && e < 1 ? `translateY(${-up.toFixed(1)}px) scale(${z.toFixed(4)})` : ""; heroCopy.style.transform = e > 0 && e < 1 ? `translateY(${-gone.toFixed(1)}px)` : ""; heroCopy.style.opacity = e ? clamp(1.25 - e * 4.6) : "";
      // the bar at the top steps aside while the headline passes under it
      const bar = e >= .34 ? 1 : clamp(1 - gone / 36); topBar.style.opacity = bar === 1 ? "" : bar; topBar.style.visibility = bar ? "" : "hidden"; root.classList.toggle("past", e >= .34); hero.style.visibility = e >= 1 ? "hidden" : "";
      attic.style.visibility = e > .02 ? "visible" : ""; attic.style.opacity = clamp((e - .02) * 9); attic.style.clipPath = e >= 1 ? "none" : `polygon(${tri.map((t) => t.map((v) => v.toFixed(1) + "px").join(" ")).join(",")})`;
      inner.style.transform = e >= 1 ? "" : `scale(${mix(.5, 1, q).toFixed(3)})`; inner.style.transformOrigin = `${mix(o[0], vw / 2, q)}px ${mix(o[1], vh / 2, q)}px`;
      if (e > .02) name = "attic"; if (e > .7 && !rang) { rang = true; first.attic(); }
      const c = climb.getBoundingClientRect(); if (c.top < vh * .5 && c.bottom > vh * .5) setStep(Math.round(clamp(-c.top / (c.height - vh)) * 10));
    }
    let best = Infinity; for (const r of rooms) { const n = r.dataset.room; if (!calm && (n === "hero" || n === "attic")) { if (opening.getBoundingClientRect().bottom > vh * .5) { enter(name); return; } continue; } const b = r.getBoundingClientRect(); if (b.top < vh * .5 && b.bottom >= vh * .5) { name = n; best = 0; } } 
    if (best === Infinity && !calm) name = now || "hero";
    enter(name);
  }
  let y0 = scrollY; addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - y0) > 6) { root.classList.toggle("down", y > y0 && y > 200); y0 = y; } }, { passive: true });
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(scroll); } }, { passive: true });
  let w0 = innerWidth; const refit = () => { measure(); scroll(); }; addEventListener("resize", () => { if (innerWidth !== w0 || matchMedia("(min-width:820px)").matches) { w0 = innerWidth; refit(); } });

  /* ---------- stairs: eleven steps down, one question on each ---------- */
  const Q = window.QUESTIONS, ask = $(".ask"), stairPerch = $('[data-perch="stairs"]');
  function setStep(i) {
    if (i === step) return; const was = step; step = i; const s = 10 - i, q = Q[i];
    const place = () => { stairPerch.style.left = `${((20 + s * 31 - 40) / 400) * 100}%`; stairPerch.style.top = `${((430 - s * 27 - 106) / 460) * 100}%`; };
    if (now === "stairs" && was >= 0) { moveTo(place); boo.hop(); } else place();
    $$(".st").forEach((e) => e.classList.toggle("lit", +e.dataset.i >= s));
    $(".n", ask).textContent = `Question ${i + 1} of 11`; $(".q", ask).textContent = q.q; ask.classList.toggle("long", q.q.length > 24);
    $(".o", ask).textContent = q.s ? `Slide between “${q.s[0]}” and “${q.s[1]}”.` : q.o.slice(0, 4).map((o) => o.split(" · ")[0].replace(/, .*/, "")).join(" / ") + (q.o.length > 4 ? " / …" : "");
    ask.classList.remove("turn"); void ask.offsetWidth; if (was >= 0) ask.classList.add("turn");
  }

  /* ---------- the attic clock ---------- */
  const hands = $$(".hand"), clock = $(".attic .clock"), out = $(".next"); let pm = new Date().getHours() >= 11 && new Date().getHours() < 23 || false;
  const setHands = (m) => hands.forEach((h) => h.style.setProperty("--a", `${h.classList.contains("hour") ? m / 2 : m * 6}deg`));
  const d0 = new Date(), start = (d0.getHours() % 12) * 60 + d0.getMinutes(); let goal = 11 * 60 + 11; while (goal < start + 720) goal += 720;
  setHands(calm ? 671 : start);
  function countdown() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate(), pm ? 23 : 11, 11); if (t <= n) t.setDate(t.getDate() + 1); const m = Math.max(1, Math.ceil((t - n) / 6e4)), h = Math.floor(m / 60); out.textContent = `Your next 11:11 ${pm ? "pm" : "am"} is in ${h ? h + " h " : ""}${m % 60} min.`; }
  function setPm(v, tug) { pm = v; root.classList.toggle("day", !pm); $$(".pick button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.pm === "1") === pm))); countdown(); if (tug) { const c = $(".cord"); c.classList.remove("pull"); void c.getBoundingClientRect(); c.classList.add("pull"); boo.look(1, -.6); setTimeout(() => boo.look(0, -1), 900); } }
  $$(".pick button").forEach((b) => b.addEventListener("click", () => setPm(b.dataset.pm === "1", true)));
  const cordEl = $(".cord"), tug = () => setPm(!pm, true); cordEl.addEventListener("click", tug); cordEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tug(); } });
  countdown(); setInterval(countdown, 30000);
  const first = {
    attic() {
      if (calm) return; const t0 = performance.now(), D = 2300;
      const f = (t) => { const u = clamp((t - t0) / D), e = 1 - (1 - u) ** 3; setHands(mix(start, goal, e)); if (u < 1) return requestAnimationFrame(f); clock.classList.add("ring"); if (now === "attic") { boo.face("laugh").pose("cheer").hop(); setTimeout(() => { if (now === "attic") boo.face("happy").pose("hold"); }, 1500); } };
      setTimeout(() => requestAnimationFrame(f), 250);
    },
    hall() { $$(".things button").forEach((b, i) => setTimeout(() => { b.classList.add("covered"); b.setAttribute("aria-pressed", "true"); if (now === "hall") { boo.look(-.8 + i * .3, -.8); if (i === 3) setTimeout(() => now === "hall" && boo.face("laugh").pose("cheer").hop(), 700); } }, calm ? 0 : 500 + i * 420)); },
    fireside() { talk(); },
  };

  /* ---------- dressing room ---------- */
  const COLOURS = [["#FFFFFF", "White"], ["#BDE8D0", "Mint"], ["#FFE48A", "Butter"], ["#BFE0F5", "Sky"], ["#FFC6D3", "Pink"], ["#FFD0A8", "Peach"]];
  const twin = $(".mirror [data-twin]"), twinBoo = new Boo(twin, { face: "happy", flip: true, arms: "wave", look: [1, .1] }), rail = $(".dressing .sheets"), dress = $(".dressing .scene");
  COLOURS.forEach(([c, n]) => { const b = document.createElement("button"); b.type = "button"; b.className = "swatch"; b.style.setProperty("--c", c); b.dataset.c = c; b.setAttribute("aria-label", `${n} sheet`); b.addEventListener("click", () => wear(b)); rail.append(b); });
  const press = () => $$(".swatch", rail).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === colour))); press();
  function wear(b) {
    if (b.dataset.c === colour) return; colour = b.dataset.c;
    const done = () => { boo.colour(colour).face("glad").squash(); twinBoo.colour(colour).face("glad").squash(); setTimeout(() => { if (now === "dressing") boo.face("happy"); twinBoo.face("happy"); }, 1200); };
    const s = dress.getBoundingClientRect(), a = b.getBoundingClientRect(), g = body.getBoundingClientRect(); press();
    if (calm) return done();
    const f = b.cloneNode(); f.classList.add("flying"); f.removeAttribute("aria-pressed"); f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); Object.assign(f.style, { left: a.left - s.left + "px", top: a.top - s.top + "px", width: a.width + "px", height: a.height + "px", transition: "none", transformOrigin: "50% 50%" }); dress.append(f);
    const dx = g.left + g.width * .42 - (a.left + a.width / 2), dy = g.top + g.height * .5 - (a.top + a.height / 2), k = g.width / a.width * .62;
    boo.look(clamp(-dx / 160, -1, 1), -1);
    f.animate([{ transform: "none" }, { transform: `translate(${dx * .5}px,${-26}px) rotate(${dx > 0 ? 14 : -14}deg) scale(1.15)`, offset: .35, easing: "cubic-bezier(.5,0,.8,.6)" }, { transform: `translate(${dx}px,${dy - g.height * .35}px) scale(${k})`, offset: .8 }, { transform: `translate(${dx}px,${dy}px) scale(${k},${k * .9})` }], { duration: 640, easing: "ease-out" }).finished.then(() => { f.remove(); done(); boo.look(1, .1); });
  }
  const MOODS = ["sleepy", "shy", "chatty", "moody", "sunny", "misty", "lazy", "tiny", "spicy", "quiet", "chill", "dreamy", "giggly", "cosy", "curious"], THINGS = ["mochi", "otter", "mango", "chai", "noodle", "comet", "pickle", "koala", "dumpling", "waffle", "cactus", "pebble", "muffin", "taco", "moth", "biscuit"];
  const nameEl = $(".ghost-name"), sayName = $("#said");
  const sized = (n) => nameEl.style.setProperty("--n", Math.max(12, n.length)); new MutationObserver(() => sized(sayName.textContent)).observe(sayName, { childList: true, characterData: true, subtree: true });
  function setName(n) { nameEl.replaceChildren(...[...n].map((c, i) => { const s = document.createElement("span"); s.textContent = c; if (!calm) s.animate([{ opacity: 0, transform: `translateY(${i % 2 ? -.5 : .5}em) rotate(${i % 2 ? 9 : -9}deg)` }, { opacity: 1, transform: "none" }], { duration: 360, delay: i * 18, easing: "cubic-bezier(.3,1.5,.5,1)", fill: "backwards" }); return s; })); }
  $("[data-reroll]").addEventListener("click", () => { const n = `${pick(MOODS)}_${pick(THINGS)}${10 + Math.floor(Math.random() * 90)}`; setName(n); sayName.textContent = n; boo.hop().face(pick(["happy", "laugh", "oh", "glad"])); twinBoo.face(boo.mood).hop(); });

  /* ---------- hall: lift a sheet to peek ---------- */
  $$(".things button").forEach((b) => b.addEventListener("click", () => { const on = b.classList.toggle("covered"); b.setAttribute("aria-pressed", String(on)); }));

  /* ---------- fireside: the first hello ---------- */
  const bestie = $(".bestie").boo, list = $(".talk"), LINES = [["b", "hi!! ok first question", "happy", "happy"], ["b", "is cereal a soup", "oh", "flat"], ["a", "at 2am? absolutely", "glad", "oh"], ["b", "finally, someone with sense", "laugh", "laugh"]];
  function talk() {
    const say = (i) => { if (i >= LINES.length) return; const [who, text, mine, theirs] = LINES[i], li = document.createElement("li"); li.className = who; li.textContent = text; list.append(li); while (list.children.length > 4) list.firstChild.remove(); if (now === "fireside") boo.face(mine); bestie.face(theirs); (who === "a" ? boo : bestie).squash(); if (!calm) setTimeout(() => say(i + 1), 1500); else say(i + 1); };
    bestie.pose("wave").wave(); bestie.face("glad"); setTimeout(() => { bestie.pose("hold"); say(0); }, calm ? 0 : 1300);
  }
  $(".bestie").addEventListener("click", () => bestie.face(pick(["laugh", "glad", "oh"])).hop());

  /* ---------- going in: the door opens and the light comes out ---------- */
  $$("[data-enter]").forEach((a) => a.addEventListener("click", (e) => {
    if (calm || e.metaKey || e.ctrlKey || e.shiftKey || now !== "porch") return; e.preventDefault();
    const d = $(".porch .panel").getBoundingClientRect(), f = $(".flood"); f.style.setProperty("--x", `${d.left + d.width / 2}px`); f.style.setProperty("--y", `${d.top + d.height * .6}px`);
    $(".porch").classList.add("open"); boo.face("laugh").pose("cheer").hop(); f.classList.add("go"); setTimeout(() => (location.href = a.href), 1050);
  }));
  addEventListener("pageshow", (e) => { if (e.persisted) { $(".flood").classList.remove("go"); $(".porch").classList.remove("open"); } });

  root.classList.remove("day"); setPm(true); setStep(calm ? 4 : 0); measure(); scroll();
  document.fonts?.ready.then(refit); addEventListener("load", refit);
})();
