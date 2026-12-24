/* The drawings behind the app screens. Listens to what ghost.js announces (boo:screen, boo:step, boo:message…) and never touches data. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = Boo.calm, body = document.body, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const on = (t, f) => document.addEventListener(`boo:${t}`, (e) => f(e.detail));
  const holder = $(".me"), host = holder.firstElementChild, boo = new Boo(host, { face: "sleep" });
  Boo.mount();
  const twin = $("[data-twin]"), twinBoo = new Boo(twin, { face: "happy", flip: true, arms: "wave", look: [1, .1] }), bestie = $(".bestie").boo;
  let opened = 0, screen = "loading", colour = "#FFFFFF", busy = 0;

  /* ---------- travelling between rooms ---------- */
  const pos = { x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0 }; let raf = 0, last = 0, was = null;
  const paint = () => { holder.style.transform = Math.abs(pos.x) + Math.abs(pos.y) < .1 && Math.abs(pos.s - 1) < .002 ? "none" : `translate(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px) scale(${pos.s.toFixed(3)})`; };
  function travel(from) {
    holder.style.transform = "none"; const b = host.getBoundingClientRect(); if (calm || !from?.width || !b.width) return;
    pos.x = from.left - b.left; pos.y = from.top - b.top; pos.s = from.width / b.width; paint(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(fly); }
  }
  function fly(t) {
    const dt = Math.min(.4, (t - last) / 1000 || .016), n = Math.ceil(dt / .017); last = t;
    for (let i = 0; i < n; i++) for (const [p, v, to] of [["x", "vx", 0], ["y", "vy", 0], ["s", "vs", 1]]) { pos[v] += (-52 * (pos[p] - to) - 12 * pos[v]) * dt / n; pos[p] += pos[v] * dt / n; }
    boo.drag(clamp(pos.vx / 600, -1, 1), clamp(pos.vy / 900, -1, 1)); holder.classList.toggle("moving", Math.abs(pos.vy) > 260); paint();
    if (Math.abs(pos.x) + Math.abs(pos.y) < .4 && Math.abs(pos.vx) + Math.abs(pos.vy) < 6 && Math.abs(pos.s - 1) < .004) { Object.assign(pos, { x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0 }); paint(); boo.drag(0, 0); raf = 0; return; }
    raf = requestAnimationFrame(fly);
  }
  const ROOM = { loading: ["porch", 0], start: ["porch", 0], key: ["porch", 0], login: ["porch", 0], name: ["dressing", 2], questions: ["stairs", 3], waiting: ["attic", 4], chat: ["fireside", 1], ended: ["fireside", 1] };
  const act = {
    loading: () => boo.flip(false).hat().hold().pose("down").face("sleep"),
    start: () => boo.flip(false).hat().hold().pose("wave").face("happy").look(-.5, -.3).wave(),
    key: () => boo.flip(false).hat().hold().pose("cheer").face("glad").look(-.4, 0),
    login: () => boo.flip(false).hat().hold("key").pose("wave").face("happy").look(-.7, -.3),
    name: () => boo.flip(false).hat().hold().pose("wave").face("happy").look(1, .1).wave(),
    questions: () => boo.flip(true).hat().hold("candle").pose("candle").face("happy").look(.6, -.4),
    waiting: () => boo.flip(false).hat("cap").hold().pose("hold").face("shy").look(0, -1),
    chat: () => boo.flip(false).hat().hold("cup").pose("cup").face("happy").look(.9, .1),
    ended: () => boo.flip(false).hat().hold().pose("hold").face("sad").look(.6, .3),
  };
  on("screen", ({ name, me, match }) => {
    if (me) wear(me.colour, true);
    const [room, floor] = ROOM[name], [old, before] = ROOM[screen], perch = $(`[data-perch="${name}"]`), from = was || host.getBoundingClientRect();
    if (room !== old && !calm && screen !== "loading") lift(floor > before);
    body.dataset.room = room; $('meta[name="theme-color"]').content = getComputedStyle(body).backgroundColor;
    if (perch && holder.parentNode !== perch) { perch.append(holder); if (screen !== "loading") travel(from); }
    screen = name; was = null; clearTimeout(busy); act[name](); $$(".lit").forEach((s) => s.classList.contains("room-scene") && s.classList.remove("lit")); $(`[data-screen="${name}"] .room-scene`)?.classList.add("lit");
    if (name === "chat" && match) { met(match, me); bestie.colour(match.partner_colour).face("happy").pose("wave"); $(".bestie").classList.toggle("late", !match.partner_here); if (match.partner_here) { bestie.wave(); cheer(); } setTimeout(() => bestie.pose("hold"), 1700); }
  });
  // the place it left is hidden by the time we hear about it, so remember where the ghost last was
  const remember = () => { const r = host.getBoundingClientRect(); if (r.width) was = r; }; addEventListener("pointerdown", remember, true); addEventListener("keydown", remember, true);
  const lifter = document.createElement("div"); lifter.className = "lift"; lifter.setAttribute("aria-hidden", "true"); body.append(lifter);
  function lift(up) {
    const s = getComputedStyle(body); lifter.style.setProperty("--c", s.backgroundColor); lifter.style.setProperty("--i", s.backgroundImage); lifter.style.setProperty("--z", s.backgroundSize); lifter.style.display = "block";
    const h = innerHeight + 150; lifter.animate([{ transform: "none" }, { transform: `translateY(${up ? h : -h}px)` }], { duration: 720, easing: "cubic-bezier(.55,0,.25,1)" }).finished.finally(() => (lifter.style.display = "none"));
  }
  const mood = (f, back, ms = 1200) => { clearTimeout(busy); boo.face(f); busy = setTimeout(() => boo.face(back), ms); };
  const cheer = () => { boo.hop(); mood("laugh", "happy", 1600); };

  /* ---------- you are matched: shown once for each match ---------- */
  const moment = $(".matched"), pairL = new Boo($(".l", moment), { face: "oh", arms: "wave", look: [1, 0] }), pairR = new Boo($(".r", moment), { face: "oh", arms: "wave", flip: true, look: [1, 0] });
  function met(match, me) {
    try { if (localStorage.getItem("boobestie:met") === String(match.id)) return; localStorage.setItem("boobestie:met", match.id); } catch { return; }
    pairL.colour(me.colour === "#FFFFFF" ? "#FFFFFF" : me.colour); pairR.colour(match.partner_colour === "#FFFFFF" ? "#FFFFFF" : match.partner_colour); $("b", moment).textContent = match.partner_name; moment.showModal();
    setTimeout(() => { pairL.pose("cheer").face("laugh").squash().hop(); pairR.pose("cheer").face("laugh").squash().hop(); }, calm ? 0 : 1150);
    setTimeout(() => { pairL.pose("wave").face("glad").wave(); pairR.pose("wave").face("glad").wave(); }, calm ? 0 : 2300);
  }
  $("button", moment).addEventListener("click", () => { const r = pairL.host.getBoundingClientRect(); moment.close(); opened = Date.now(); travel(r); cheer(); if (matchMedia("(hover: hover)").matches) $("#msg").focus(); });

  /* ---------- dressing room ---------- */
  function wear(c, quiet) {
    if (!c || c === colour) return; colour = c; const fill = c === "#FFFFFF" ? "#FFFFFF" : c;
    const done = () => { boo.colour(fill); twinBoo.colour(fill); if (!quiet) { boo.squash(); twinBoo.squash().face("glad"); mood("glad", "happy"); setTimeout(() => twinBoo.face("happy"), 1200); } };
    const b = $(`.swatch[data-c="${c}"]`), dress = $(".dress"); if (quiet || calm || !b?.offsetWidth) return done();
    const s = dress.getBoundingClientRect(), a = b.getBoundingClientRect(), g = host.getBoundingClientRect(), f = b.cloneNode(); f.className = "swatch flying"; f.removeAttribute("aria-pressed"); f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); delete f.dataset.c;
    Object.assign(f.style, { left: a.left - s.left + "px", top: a.top - s.top + "px", width: a.width + "px", height: a.height + "px", transition: "none", transformOrigin: "50% 50%" }); dress.append(f);
    const dx = g.left + g.width * .42 - (a.left + a.width / 2), dy = g.top + g.height * .5 - (a.top + a.height / 2), k = g.width / a.width * .62;
    f.animate([{ transform: "none" }, { transform: `translate(${dx * .5}px,-26px) rotate(${dx > 0 ? 14 : -14}deg) scale(1.15)`, offset: .35, easing: "cubic-bezier(.5,0,.8,.6)" }, { transform: `translate(${dx}px,${dy - g.height * .35}px) scale(${k})`, offset: .8 }, { transform: `translate(${dx}px,${dy}px) scale(${k},${k * .9})` }], { duration: 640, easing: "ease-out" }).finished.then(() => { f.remove(); done(); });
  }
  on("me", ({ me }) => { wear(me.colour, true); cheer(); twinBoo.hop(); });
  on("colour", ({ colour: c }) => wear(c));
  on("name", () => { boo.hop(); twinBoo.hop(); const f = ["laugh", "glad", "oh"][Math.floor(Math.random() * 3)]; mood(f, "happy", 900); twinBoo.face(f); setTimeout(() => twinBoo.face("happy"), 900); });

  /* ---------- stairs: one step up for every answer ---------- */
  const stair = $('[data-perch="questions"]'); let at = -1;
  on("step", ({ step: i }) => {
    if (i === at) return; const from = host.getBoundingClientRect();
    stair.style.left = `${((20 + i * 31 - 30) / 400) * 100}%`; stair.style.top = `${((430 - i * 27 - 106) / 460) * 100}%`;
    $$(".st").forEach((e) => e.classList.toggle("lit", +e.dataset.i <= i));
    if (screen === "questions" && from.width && holder.parentNode === stair) { travel(from); boo.hop(); if (i > at) mood(i === 10 ? "laugh" : ["glad", "happy", "oh"][i % 3], "happy", 800); } at = i;
  });

  /* ---------- attic: the clock tells the real time ---------- */
  const setHands = () => { const d = new Date(), m = (d.getHours() % 12) * 60 + d.getMinutes(); $$(".loft .hand").forEach((h) => h.style.setProperty("--a", `${h.classList.contains("hour") ? m / 2 : m * 6}deg`)); if (m === 671 && screen === "waiting" && !calm) { $(".loft .clock").classList.add("ring"); mood("laugh", "oh", 3000); } };
  setHands(); setInterval(setHands, 15000);
  on("waiting", ({ pick }) => $(".loft").classList.toggle("am", pick === "am"));
  $(".loft").addEventListener("click", () => { if (!calm) { const c = $(".loft .clock"); c.classList.remove("ring"); void c.getBoundingClientRect(); c.classList.add("ring"); } mood("oh", "shy"); boo.hop(); });

  /* ---------- fireside ---------- */
  on("screen", ({ name }) => { if (name === "chat") opened = Date.now(); });
  on("message", ({ mine }) => { if (Date.now() - opened < 1500 && !document.hasFocus()) return; const all = $$(".thread .msg"), m = all[all.length - 1]; if (Date.now() - opened > 1500) { m?.classList.add("new"); if (mine) { boo.squash(); bestie.face("oh"); setTimeout(() => bestie.face("happy"), 900); } else { bestie.hop().face("laugh"); setTimeout(() => bestie.face("happy"), 1400); mood("glad", "happy"); } } });
  on("arrived", () => { $(".bestie").classList.remove("late"); bestie.pose("wave").wave(); setTimeout(() => bestie.pose("hold"), 2000); cheer(); });
  $("#msg").addEventListener("input", (e) => boo.look(.9, e.target.value ? .7 : .1));
})();
