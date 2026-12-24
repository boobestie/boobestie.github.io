/* The boobestie ghost: one drawn character, inked at runtime so its body can lean, stretch and drag its tail.
   new Boo(element, { colour, face, arms, hat, hold, flip })
   boo.face("laugh"), boo.colour("#FFC6D3"), boo.wave(), boo.hop(), boo.push(vx, vy), boo.look(x, y) */
(() => {
  const CLOTH = { "#BDE8D0": "#C3DACC", "#FFE48A": "#F2DF9F", "#BFE0F5": "#BDD4EC", "#FFC6D3": "#E9CCCE", "#FFD0A8": "#E9CFB4" };
  const NS = "http://www.w3.org/2000/svg", K = "#0D1738", W = "#FFFFFF";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
  const n1 = (v) => Math.round(v * 10) / 10;

  /* ---------- ink: an uneven, hand-pressed line along a path ---------- */
  const rnd = (s) => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (seed) => (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = rnd(i + seed * 57), b = rnd(i + 1 + seed * 57); return (a + (b - a) * u) * 2 - 1; };
  const probe = el("path", {});
  function sample(d, step) { probe.setAttribute("d", d); const L = probe.getTotalLength(), n = Math.max(5, Math.round(L / step)); return Array.from({ length: n + 1 }, (_, i) => { const p = probe.getPointAtLength((L * i) / n); return [p.x, p.y]; }); }
  function pen(count, w, { taper = .55, press = .3, wob = .45, seed = 1, step = 6, closed = false } = {}) {
    const N = noise(seed), M = noise(seed + 9), T = count * step;
    return Array.from({ length: count + 1 }, (_, i) => { const s = i * step, e = Math.min(1, Math.min(s, T - s) / Math.min(T / 2, w * 9));
      return [Math.max(.25, (w / 2) * (closed ? 1 : 1 - taper * (1 - e) ** 1.6) * (1 + press * N(s / 38))), wob * M(s / 24)]; });
  }
  const curve = (p) => { let s = n1(p[0][0]) + " " + n1(p[0][1]); for (let i = 1; i < p.length - 1; i++) s += `Q${n1(p[i][0])} ${n1(p[i][1])} ${n1((p[i][0] + p[i + 1][0]) / 2)} ${n1((p[i][1] + p[i + 1][1]) / 2)}`; const l = p[p.length - 1]; return s + `L${n1(l[0])} ${n1(l[1])}`; };
  function trace(pts, ws) {
    const a = [], b = [], n = pts.length - 1;
    for (let i = 0; i <= n; i++) { const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n, i + 1)]; let tx = B[0] - A[0], ty = B[1] - A[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const [h, o] = ws[i], x = pts[i][0] - ty * o, y = pts[i][1] + tx * o; a.push([x - ty * h, y + tx * h]); b.push([x + ty * h, y - tx * h]); }
    return "M" + curve(a) + "L" + curve(b.reverse()) + "Z";
  }
  const ink = (d, w = 2.4, o = {}) => { const p = sample(d, 4); return trace(p, pen(p.length - 1, w, { ...o, step: 4 })); };
  const line = (g, d, w, o = {}) => el("path", { d: ink(d, w, o), fill: o.c || K }, g);
  const shape = (g, d, fill, w = 2.4, o = {}) => { el("path", { d, fill }, g); return line(g, d, w, o); };
  const oval = (x, y, a, b = a) => `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`;

  /* ---------- the drawing ---------- */
  const BODY = "M50 4C76 4 89 26 89 50C89 74 91 90 99 104C106 116 117 117 125 108C128 126 106 141 85 134C72 129 63 122 52 125C39 129 30 137 20 129C10 121 13 106 13 88C12 70 11 60 11 48C11 24 26 4 50 4Z";
  const SIDE = "M80 20C88 34 89 42 89 50C89 74 91 90 99 104C106 116 117 117 125 108C128 126 106 141 85 134C72 129 63 122 52 125C80 112 86 70 80 20Z";
  const FOLDS = ["M30 110C29 117 27 122 25 126", "M52 107C53 113 52 118 51 121", "M75 111C77 119 82 125 87 128"];
  const ARMS = {
    left: ["M28 78C19 82 16 92 21 98C28 100 35 92 36 84", [30, 80]],
    leftUp: ["M29 86C19 82 9 72 7 63C0 62 0 73 4 80C9 89 19 95 27 97", [29, 90]],
    leftHold: ["M33 80C40 84 47 88 52 87C58 91 52 99 45 98C39 98 33 95 29 92", [32, 86]],
    right: ["M72 78C81 82 84 92 79 98C72 100 65 92 64 84", [70, 80]],
    rightUp: ["M71 86C81 82 91 72 93 63C100 62 100 73 96 80C91 89 81 95 73 97", [71, 90]],
    rightHold: ["M80 79C78 86 70 90 63 88C57 91 61 99 68 98C75 98 82 94 85 88", [80, 84]],
  };
  const MOUTH = {
    smile: (g) => line(g, "M42 58C46 64 54 64 58 58", 2.5), small: (g) => line(g, "M46 59C48 62 52 62 54 59", 2.4), flat: (g) => line(g, "M45 60C49 59 52 60 56 60", 2.4),
    oh: (g) => el("path", { d: oval(50, 61, 3.3, 4.2), fill: K }, g), sad: (g) => line(g, "M44 63C47 59 53 59 56 63", 2.4),
    laugh: (g) => { shape(g, "M39 56C46 59 54 59 61 56C61 71 40 72 39 56Z", K, 2); el("path", { d: "M44 65C47 61 54 61 56 65C53 69 47 69 44 65Z", fill: "#C98A6B" }, g); },
  };
  const FACES = { happy: ["open", "smile"], shy: ["open", "small"], calm: ["shut", "small"], sleep: ["shut", "oh"], laugh: ["squint", "laugh"], glad: ["squint", "smile"], oh: ["wide", "oh"], flat: ["open", "flat"], sad: ["open", "sad"] };
  const HATS = {
    cap: (g) => { const y = "#3E57B0", b = "#7F9BE3"; shape(g, "M20 20C28 2 48 -8 66 -4C88 0 104 18 108 40C98 30 88 26 82 24C80 18 76 14 74 14C56 6 36 8 20 20Z", b, 2.4);
      ["M44 -1C46 4 46 8 45 12", "M62 -4C66 2 67 8 66 12", "M80 3C81 10 80 17 78 20", "M95 16C93 22 91 25 89 27"].forEach((d) => line(g, d, 3.4, { c: W, taper: .2 }));
      shape(g, "M16 24C32 6 66 4 84 22C86 28 84 31 80 30C62 16 36 18 22 31C16 32 14 28 16 24Z", y, 2.2); ["M108 40L104 52", "M108 40L110 54", "M108 40L116 51"].forEach((d) => line(g, d, 2.6, { c: y })); },
  };
  const HOLD = {
    candle: (g) => { const c = el("g", { transform: "translate(92 34)" }, g); shape(c, "M0 6H11V33H0Z", W, 2.4); const f = el("g", { class: "boo-flame" }, c); el("path", { d: "M5.5 -15C13 -6 11 4 5.5 4C0 4 -2 -6 5.5 -15Z", fill: "#C98A6B" }, f); el("path", { d: "M5.5 -7C9 -2 8 2 5.5 2C3 2 2 -2 5.5 -7Z", fill: "#FFC83D" }, f); },
    cup: (g) => { const c = el("g", { transform: "translate(47 82)" }, g); shape(c, "M0 0H19C19 11 15 16 9.5 16C4 16 0 11 0 0Z", W, 2.2); line(c, "M19 3C26 2 26 11 17 11", 2.2); },
    key: (g) => { const c = el("g", { transform: "translate(92 60) rotate(-24)" }, g), y = "#3E57B0"; shape(c, "M4 -16H10V34H4Z", y, 2); shape(c, "M10 20H20V25H16V29H20V34H10Z", y, 2); shape(c, "M7 -44C19 -44 22 -32 20 -18C16 -14 13 -18 7 -14C1 -18 -2 -14 -6 -18C-8 -32 -5 -44 7 -44Z", y, 2.4); el("path", { d: oval(3, -31, 1.7, 2.4) + oval(11, -31, 1.7, 2.4), fill: K }, c); },
  };

  /* ---------- spring ---------- */
  class Spring { constructor(v, k = 170, c = 13) { this.x = this.to = v; this.v = 0; this.k = k; this.c = c; }
    step(dt) { this.v += (-this.k * (this.x - this.to) - this.c * this.v) * dt; this.x += this.v * dt; return Math.abs(this.v) > .004 || Math.abs(this.x - this.to) > .002; } }

  /* one clock for every ghost; it stops when nobody is moving */
  const live = new Set(); let raf = 0, last = 0;
  function tick(t) { const dt = Math.min(.4, (t - last) / 1000 || .016); last = t; for (const b of live) if (!b.step(dt)) live.delete(b); raf = live.size ? requestAnimationFrame(tick) : 0; }
  const wake = (b) => { if (calm) { b.settle(); return; } live.add(b); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const seen = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { const b = e.target.boo; b.on = e.isIntersecting; e.target.classList.toggle("on", b.on); }), { rootMargin: "40px" }) : null;

  const pts0 = sample(BODY, 6), pen0 = pen(pts0.length - 1, 2.8, { closed: true, seed: 5 }), side0 = sample(SIDE, 8), folds0 = FOLDS.map((d, i) => { const p = sample(d, 4); return [p, pen(p.length - 1, 1.5, { taper: 1, seed: i + 2, step: 4 })]; });

  class Boo {
    constructor(host, o = {}) {
      this.host = host; host.boo = this; host.classList.add("boo");
      const svg = (this.svg = el("svg", { viewBox: "-10 -24 144 168", "aria-hidden": "true", focusable: "false", ...(host instanceof SVGElement ? { width: 144, height: 168 } : {}) }, host));
      this.root = el("g", { transform: o.flip ? "translate(100 0) scale(-1 1)" : "" }, svg);
      this.fillP = el("path", {}, this.root); this.shadeP = el("path", { fill: "#223A80", "fill-opacity": ".16" }, this.root); this.lineP = el("path", { fill: K }, this.root);
      this.foldP = el("path", { fill: K, opacity: ".8" }, this.root);
      this.head = el("g", {}, this.root); this.faceG = el("g", {}, this.head); this.hatG = el("g", {}, this.head);
      this.arms = { l: el("g", {}, this.root), r: el("g", {}, this.root) }; this.holdG = el("g", {}, this.root); this.root.insertBefore(this.holdG, this.arms.l);
      this.s = { lean: new Spring(0, 120, 9), tall: new Spring(1, 210, 12), tx: new Spring(0, 60, 6), ty: new Spring(0, 60, 6), lx: new Spring(0, 160, 20), ly: new Spring(0, 160, 20), arm: new Spring(0, 260, 12), y: new Spring(0, 190, 11) };
      this.phase = 0; this.colour(o.colour || W); this.face(o.face || "happy"); this.pose(o.arms || "down");
      if (o.hat) this.hat(o.hat); if (o.hold) this.hold(o.hold);
      if (o.look) { this.s.lx.x = this.s.lx.to = o.look[0]; this.s.ly.x = this.s.ly.to = o.look[1]; }
      this.lineP.style.display = "none"; this.draw(); if (seen) seen.observe(host);
      if (!calm) { const blink = () => { this.timer = setTimeout(() => { if (this.on) this.blink(); blink(); }, 2600 + Math.random() * 4200); }; blink(); }
    }
    settle() { for (const k in this.s) { this.s[k].x = this.s[k].to; this.s[k].v = 0; } this.draw(); }
    step(dt) { let busy = false, e = 0; const n = Math.ceil(dt / .017); for (const k in this.s) for (let i = 0; i < n; i++) if (this.s[k].step(dt / n)) busy = true; e = Math.abs(this.s.tx.v) + Math.abs(this.s.ty.v) + Math.abs(this.s.lean.v) * 2; this.phase += dt * Math.min(16, 3 + e * 3); this.rip = Math.min(1, e * .5); this.draw(); return busy; }
    bend([x, y]) { const s = this.s, u = Math.max(0, Math.min(1, y / 134)), t = Math.max(0, (y - 82) / 52), h = s.tall.x, r = this.rip || 0;
      return [50 + (x - 50) / Math.sqrt(h) * (1 + (h - 1) * -.1) + s.lean.x * 34 * (1 - u) * (1 - u * .3) + s.tx.x * 26 * t * t + r * 3 * t * Math.sin(this.phase + y / 13), 134 - (134 - y) * h + s.ty.x * 26 * t * t * (.55 + Math.abs(x - 50) / 190) + r * 2.4 * t * Math.sin(this.phase * 1.2 + x / 12)]; }
    draw() {
      const s = this.s, p = pts0.map((q) => this.bend(q));
      const flat = (a) => "M" + a.map((q) => n1(q[0]) + " " + n1(q[1])).join("L") + "Z";
      this.fillP.setAttribute("d", flat(p)); this.lineP.setAttribute("d", trace(p, pen0)); this.shadeP.setAttribute("d", flat(side0.map((q) => this.bend(q))));
      this.foldP.setAttribute("d", folds0.map(([a, w]) => trace(a.map((q) => this.bend(q)), w)).join(""));
      const at = this.bend([50, 48]), aa = this.bend([50, 86]);
      this.head.setAttribute("transform", `translate(${n1(at[0] - 50)} ${n1(at[1] - 48)}) rotate(${n1(s.lean.x * 9)} 50 48)`);
      this.faceG.setAttribute("transform", `translate(${n1(s.lx.x * 13)} ${n1(s.ly.x * 9)})`);
      const m = `translate(${n1(aa[0] - 50)} ${n1(aa[1] - 86)})`; this.holdG.setAttribute("transform", m);
      this.arms.l.setAttribute("transform", `${m} rotate(${n1(-s.arm.x * 14 * (this.swing === "l" ? 1 : .25))} ${this.pl})`); this.arms.r.setAttribute("transform", `${m} rotate(${n1(s.arm.x * 14 * (this.swing === "l" ? .25 : 1))} ${this.pr})`);
      this.svg.style.transform = Math.abs(s.y.x) > .01 ? `translateY(${n1(s.y.x)}%)` : "";
    }
    colour(c) { c = CLOTH[c.toUpperCase()] || c; this.fill = c; this.fillP.setAttribute("fill", c); this.host.querySelectorAll(".boo-arm").forEach((a) => a.setAttribute("fill", c)); return this; }
    face(name) {
      if (this.mood === name) return this; this.mood = name; const [eyes, mouth] = FACES[name] || FACES.happy, g = this.faceG; g.replaceChildren();
      el("path", { d: oval(28, 57, 5.6, 3.3) + oval(72, 57, 5.6, 3.3), fill: "#D99A86", "fill-opacity": ".5" }, g);
      this.eyes = el("g", { class: "boo-eyes" }, g);
      if (eyes === "open" || eyes === "wide") { const b = eyes === "wide" ? 6.2 : 5.2; el("path", { d: oval(37, 46, 3.8, b) + oval(63, 46, 3.8, b), fill: K }, this.eyes); el("path", { d: oval(38.3, 43.8, 1.2) + oval(64.3, 43.8, 1.2), fill: W }, this.eyes); const l = eyes === "wide" ? 4 : 0; line(g, `M32 ${35 - l}C35 ${32 - l} 39 ${32 - l} 42 ${34 - l}`, 1.6, { taper: 1 }); line(g, `M58 ${34 - l}C61 ${32 - l} 65 ${32 - l} 68 ${35 - l}`, 1.6, { taper: 1 }); }
      if (eyes === "shut") { line(g, "M31 46C34 51 39 51 42 46", 2.5); line(g, "M58 46C61 51 66 51 69 46", 2.5); }
      if (eyes === "squint") { line(g, "M31 48C34 41 39 41 42 48", 2.6); line(g, "M58 48C61 41 66 41 69 48", 2.6); }
      MOUTH[mouth](g); return this;
    }
    pose(name) {
      const set = { down: ["left", "right"], wave: ["left", "rightUp"], cheer: ["leftUp", "rightUp"], hold: ["leftHold", "rightHold"], candle: ["left", "rightUp"], cup: ["leftHold", "rightHold"] }[name] || ["left", "right"];
      [["l", set[0]], ["r", set[1]]].forEach(([k, a]) => { const [d, c] = ARMS[a], g = this.arms[k]; g.replaceChildren(); el("path", { d, fill: this.fill, class: "boo-arm" }, g); line(g, d, 2.5, { taper: .7 }); this["p" + k] = c.join(" "); });
      this.poseName = name; this.draw(); return this;
    }
    hat(n) { this.hatG.replaceChildren(); if (HATS[n]) HATS[n](this.hatG); return this; }
    hold(n) { this.holdG.replaceChildren(); if (HOLD[n]) HOLD[n](this.holdG); return this; }
    flip(v) { this.root.setAttribute("transform", v ? "translate(100 0) scale(-1 1)" : ""); return this; }
    blink() { if (!this.eyes) return; this.eyes.classList.add("shut"); setTimeout(() => this.eyes.classList.remove("shut"), 130); }
    look(x, y) { this.s.lx.to = Math.max(-1, Math.min(1, x)); this.s.ly.to = Math.max(-1, Math.min(1, y)); wake(this); return this; }
    lookAt(cx, cy) { const r = this.host.getBoundingClientRect(), f = this.root.getAttribute("transform") ? -1 : 1; return this.look(((cx - r.left - r.width * .42) / (r.width * 1.6)) * f, (cy - r.top - r.height * .4) / (r.height * 1.6)); }
    push(vx, vy) { this.s.lean.v += vx * 5; this.s.tx.v -= vx * 9; this.s.ty.v -= vy * 9; this.s.tall.v += Math.abs(vy) * 1.6; wake(this); return this; }
    drag(vx, vy) { this.s.lean.to = Math.max(-.7, Math.min(.7, vx)); this.s.tx.to = Math.max(-1.3, Math.min(1.3, -vx * 1.6)); this.s.ty.to = Math.max(-1.7, Math.min(.8, -vy * 1.4)); this.s.tall.to = 1 + Math.min(.2, Math.abs(vy) * .13); wake(this); return this; }
    hop() { this.s.y.v = -230; this.s.tall.v = 2.6; this.s.ty.v = 6; wake(this); return this; }
    squash() { this.s.tall.v = -3.4; this.s.ty.v = 5; wake(this); return this; }
    wave(side) { this.swing = side; this.s.arm.v = 30; wake(this); clearTimeout(this.wv); let n = 0; const go = () => { if (n++ < 3) { this.s.arm.v = n % 2 ? -34 : 34; wake(this); this.wv = setTimeout(go, 230); } }; if (!calm) this.wv = setTimeout(go, 230); return this; }
    remove() { clearTimeout(this.timer); live.delete(this); if (seen) seen.unobserve(this.host); this.svg.remove(); }
  }
  Boo.calm = calm; Boo.Spring = Spring; Boo.ink = ink; Boo.K = K; Boo.W = W;
  // <div data-boo='{"face":"laugh"}'> becomes a ghost
  Boo.mount = (root = document) => root.querySelectorAll("[data-boo]").forEach((h) => { if (!h.boo) new Boo(h, JSON.parse(h.dataset.boo || "{}")); });
  window.Boo = Boo;
})();
