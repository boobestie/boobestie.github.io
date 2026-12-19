/* desk.html: pair waiting ghosts by hand. Each ghost sees the match at their own next 11:11. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const SB = window.SB, sb = SB.client, Q = window.QUESTIONS;
  const view = (name) => $$("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== name));
  const errOut = (sel, msg) => { const e = $(sel); e.textContent = msg || ""; e.hidden = !msg; };
  const short = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const when = (iso) => short.format(new Date(iso));
  const until = (iso) => {
    const ms = new Date(iso) - Date.now();
    if (ms <= 0) return "now";
    const m = Math.ceil(ms / 60000), h = Math.floor(m / 60);
    return h ? `in ${h} h ${m % 60} min` : `in ${m} min`;
  };
  const ago = (iso) => { const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d < 1 ? "today" : d === 1 ? "1 day" : `${d} days`; };
  const ans = (a, i) => {
    const q = Q[i], v = a?.[i];
    if (v == null) return "";
    return q.s ? `${v}/11 (${v < 6 ? q.s[0] : v > 6 ? q.s[1] : "middle"})` : q.o[v];
  };

  /* ---------- fit: same language matters most ---------- */
  function score(a, b) {
    let s = 0;
    for (let i = 0; i < 10; i++) {
      const x = a.answers[i], y = b.answers[i];
      if (Q[i].s) { if (Math.abs(x - y) <= 2) s += 1; }
      else if (x === y) s += i === 0 ? 5 : i === 1 ? 2 : 1;
    }
    return s; // max 5 + 2 + 8 = 15
  }

  /* ---------- tabs ---------- */
  $$("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    $$("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $$("[data-tabpane]").forEach((p) => (p.hidden = p.dataset.tabpane !== b.dataset.tab));
  }));
  $("[data-refresh]").addEventListener("click", () => load());

  /* ---------- waiting ghosts ---------- */
  let people = [], A = null, B = null;
  function renderWaiting() {
    $("[data-n-waiting]").textContent = people.length ? `(${people.length})` : "";
    const box = $("[data-groups]");
    box.replaceChildren();
    if (!people.length) { box.append(el("p", "hint", "Nobody is waiting right now.")); return; }
    const groups = new Map();
    people.forEach((p) => { const k = p.slot; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
    for (const [slot, list] of groups) {
      const g = el("section", "group");
      const h = el("h2", "", `${when(slot)} `);
      h.append(el("span", "", `· ${until(slot)} · ${list.length} ghost${list.length > 1 ? "s" : ""}`));
      const ul = el("ul", "ghosts");
      list.forEach((p) => {
        const li = el("li");
        const b = el("button", "gh");
        b.type = "button";
        if (p === A || p === B) b.classList.add("sel");
        const dot = el("span", "dot"); dot.style.background = p.colour;
        const txt = el("div");
        txt.append(el("b", "", p.ghost_name));
        txt.append(el("small", "", `${ans(p.answers, 0).split(" · ")[0]} · 11:11 ${p.pick} · ${p.tz}`));
        txt.append(el("small", "", `${ans(p.answers, 1)} · waiting ${ago(p.waiting_since)}${p.past_matches ? ` · ${p.past_matches} past` : ""}`));
        if (p.reports_against) txt.append(el("small", "flag", `Reported ${p.reports_against}×`));
        if (A && p !== A && !B) txt.append(el("small", "", `Fit with ${A.ghost_name}: ${score(A, p)}/15`));
        b.append(dot, txt);
        b.addEventListener("click", () => select(p));
        li.append(b);
        ul.append(li);
      });
      g.append(h, ul);
      box.append(g);
    }
  }
  function select(p) {
    if (p === A) A = null;
    else if (p === B) B = null;
    else if (!A) A = p;
    else B = p;
    if (!A && B) { A = B; B = null; }
    renderPair();
    renderWaiting();
  }
  function renderPair() {
    const pair = $("[data-pair]");
    $("[data-hint]").hidden = Boolean(A && B);
    errOut("[data-pair-err]");
    if (!(A && B)) { pair.hidden = true; return; }
    pair.hidden = false;
    $("[data-pair-title]").textContent = `${A.ghost_name} + ${B.ghost_name}`;
    $("[data-pair-score]").textContent = `fit ${score(A, B)}/15`;
    const body = $("[data-compare]");
    body.replaceChildren();
    const head = el("tr");
    head.append(el("th", "", ""), el("td", "", A.ghost_name), el("td", "", B.ghost_name));
    body.append(head);
    Q.forEach((q, i) => {
      const tr = el("tr");
      const x = A.answers[i], y = B.answers[i];
      if (i < 10 && (q.s ? Math.abs(x - y) <= 2 : x === y)) tr.className = "same";
      if (i === 0 && x !== y) tr.className = "clash";
      tr.append(el("th", "", q.q), el("td", "", ans(A.answers, i)), el("td", "", ans(B.answers, i)));
      body.append(tr);
    });
    const tz = el("tr");
    tz.append(el("th", "", "Time zone"), el("td", "", A.tz.replace(/_/g, " ")), el("td", "", B.tz.replace(/_/g, " ")));
    body.append(tz);
    const tr = el("tr");
    tr.append(el("th", "", "They see it at"), el("td", "", `${when(A.slot)} (${until(A.slot)})`), el("td", "", `${when(B.slot)} (${until(B.slot)})`));
    body.append(tr);
  }
  $("[data-clear]").addEventListener("click", () => { A = B = null; renderPair(); renderWaiting(); });
  $("[data-match]").addEventListener("click", async (e) => {
    if (!(A && B)) return;
    const btn = e.currentTarget; btn.disabled = true;
    try {
      await SB.rpc("admin_create_match", { p_a: A.user_id, p_b: B.user_id });
      A = B = null;
      await load();
    } catch (err) { errOut("[data-pair-err]", err.message); }
    finally { btn.disabled = false; }
  });

  /* ---------- matches ---------- */
  function renderMatches(rows) {
    const ul = $("[data-matches]");
    ul.replaceChildren();
    if (!rows.length) { ul.append(el("li", "", "No matches yet.")); return; }
    rows.forEach((m) => {
      const li = el("li");
      const g = el("div", "grow");
      g.append(el("b", "", `${m.a_name} + ${m.b_name}`));
      const seen = (t) => (new Date(t) <= Date.now() ? "seen" : until(t));
      g.append(el("small", "", `${m.status} · ${m.messages} messages · ${m.a_name}: ${seen(m.a_reveal_at)} · ${m.b_name}: ${seen(m.b_reveal_at)}`));
      li.append(g);
      const notSeen = new Date(m.a_reveal_at) > Date.now() && new Date(m.b_reveal_at) > Date.now();
      if (notSeen) li.append(button("Undo", async () => { await SB.rpc("admin_undo_match", { p_match: m.id }); await load(); }));
      if (m.status === "open" && (new Date(m.a_reveal_at) > Date.now() || new Date(m.b_reveal_at) > Date.now())) {
        li.append(button("Show now", async () => {
          if (!confirm("Show this match to both ghosts right now, instead of at their 11:11?")) return;
          await SB.rpc("admin_reveal_now", { p_match: m.id }); await load();
        }));
      }
      if (m.messages) li.append(button("Read chat", () => openChat(m.id, `${m.a_name} + ${m.b_name}`)));
      ul.append(li);
    });
  }
  function button(text, fn) {
    const b = el("button", "btn line", text);
    b.type = "button";
    b.addEventListener("click", async () => { b.disabled = true; try { await fn(); } catch (err) { alert(err.message); } finally { b.disabled = false; } });
    return b;
  }

  /* ---------- reports ---------- */
  function renderReports(rows) {
    $("[data-n-reports]").textContent = rows.length ? `(${rows.length})` : "";
    const ul = $("[data-reports]");
    ul.replaceChildren();
    if (!rows.length) { ul.append(el("li", "", "No reports.")); return; }
    rows.forEach((r) => {
      const li = el("li");
      const g = el("div", "grow");
      g.append(el("b", "", `${r.reporter_name || "deleted ghost"} reported ${r.other_name || "a deleted ghost"}`));
      g.append(el("small", "", `${when(r.created_at)}${r.reason ? ` · “${r.reason}”` : ""}`));
      li.append(g, button("Read chat", () => openChat(r.match_id, `${r.reporter_name} + ${r.other_name}`)));
      ul.append(li);
    });
  }
  const chatSheet = $("[data-chat-sheet]");
  $("[data-close]").addEventListener("click", () => chatSheet.close());
  async function openChat(id, title) {
    const { data: msgs, error } = await sb.from("messages").select("*").eq("match_id", id).order("created_at").limit(1000);
    if (error) throw error;
    const { data: m } = await sb.from("matches").select("a").eq("id", id).maybeSingle();
    $("[data-chat-title]").textContent = title;
    const t = $("[data-chat-thread]");
    t.replaceChildren(...(msgs || []).map((x) => { const p = el("p", `msg ${x.sender === m?.a ? "them" : "me"}${x.hidden ? " hid" : ""}`, x.body); p.title = when(x.created_at); return p; }));
    if (!msgs?.length) t.append(el("p", "sys", "No messages."));
    chatSheet.showModal();
  }

  /* ---------- load ---------- */
  async function load() {
    const [w, m, r] = await Promise.all([SB.rpc("admin_waiting"), SB.rpc("admin_matches"), SB.rpc("admin_reports")]);
    const keep = (p) => p && w.find((x) => x.user_id === p.user_id);
    people = w; A = keep(A) || null; B = keep(B) || null;
    renderWaiting(); renderPair(); renderMatches(m); renderReports(r);
  }

  async function route() {
    const s = await SB.session();
    $("[data-logout]").hidden = !s;
    if (!s) return view("login");
    if (!(await SB.rpc("is_admin"))) return view("nope");
    view("desk");
    await load();
  }
  $("[data-logout]").addEventListener("click", async () => { await SB.signOut(); route(); });
  $("[data-loginform]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = SB.clean($("#login-key").value);
    try { await SB.signIn(raw); $("#login-key").value = ""; errOut("[data-login-err]"); await route(); }
    catch (err) { errOut("[data-login-err]", /invalid login/i.test(err.message) ? "That key didn't work." : err.message); }
  });

  if (!SB.ready) { $("[data-loading-msg]").textContent = "Not connected yet."; return; }
  route().catch((err) => { $("[data-loading-msg]").textContent = err.message; });
  setInterval(() => { if (!$("[data-view=desk]").hidden && !document.hidden) load().catch(() => {}); }, 60000);
})();
