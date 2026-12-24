/* ghost.html: key → 18+ → ghost name → 11 questions → wait for 11:11 → you are matched → chat that stays. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const SB = window.SB, sb = SB.client, Q = window.QUESTIONS;
  const DRAFT = "boobestie:draft"; // unfinished answers, this device only
  const COLOURS = [["#FFFFFF", "White"], ["#BDE8D0", "Mint"], ["#FFE48A", "Butter"], ["#BFE0F5", "Sky"], ["#FFC6D3", "Pink"], ["#FFD0A8", "Peach"]];
  const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  let me = null, wish = null, match = null;
  let chatSub = null, waitTimer = 0, revealTimer = 0, pollTimer = 0;

  // tells scenes.js what just happened, so the drawings can react; nothing here depends on it
  const tell = (type, detail = {}) => document.dispatchEvent(new CustomEvent(`boo:${type}`, { detail }));

  /* ---------- screens ---------- */
  const menuBtn = $("[data-menu]");
  function show(name) {
    $$("[data-screen]").forEach((s) => (s.hidden = s.dataset.screen !== name));
    menuBtn.hidden = !me;
    document.body.classList.toggle("in-chat", name === "chat");
    if (name !== "waiting") { clearInterval(waitTimer); clearTimeout(revealTimer); }
    if (name !== "chat") stopChat();
    const h = $(`[data-screen="${name}"] h1`);
    if (h && name !== "loading") { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    scrollTo(0, 0);
    tell("screen", { name, me, match });
    if (name === "name") renderName();
    if (name === "questions") startQuiz();
    if (name === "waiting") startWaiting();
    if (name === "chat") openChat();
  }
  const errOut = (sel, msg) => { const e = $(sel); e.textContent = msg || ""; e.hidden = !msg; };
  const friendly = (e) => {
    if (!navigator.onLine) return "You're offline. Check your connection and try again.";
    const m = e?.message || "";
    if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a minute and try again.";
    return m || "Something went wrong. Try again.";
  };

  /* ---------- where should this ghost be? ---------- */
  async function route() {
    const s = await SB.session();
    if (!s) { me = null; return show("start"); }
    const { data: prof, error } = await sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    if (error) throw error;
    me = prof;
    if (!me) return show("name");
    match = (await SB.rpc("my_match"))?.[0] || null;
    if (match?.status === "open") return show("chat");
    wish = await SB.rpc("refresh_wish");
    if (!wish?.id) return show("questions");
    show("waiting");
  }

  /* ---------- start / key / log in ---------- */
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => (b.dataset.go === "create" ? newKey() : show(b.dataset.go))));

  const keyWords = $("[data-key-words]"), keyInput = $("[data-key-input]"), copyBtn = $("[data-copy]"), saved = $("[data-saved]");
  let pendingKey = "";
  function newKey() {
    pendingKey = SB.newKey();
    keyWords.textContent = pendingKey;
    keyInput.value = pendingKey;
    copyBtn.textContent = "Copy key";
    saved.checked = false;
    errOut("[data-key-err]");
    show("key");
  }
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(pendingKey); copyBtn.textContent = "Copied"; }
    catch { copyBtn.textContent = "Select the key above to copy it"; }
  });
  $("[data-keyform]").addEventListener("submit", async (e) => {
    e.preventDefault(); // leaving the form lets a password manager offer to save the key
    if (!saved.checked) { errOut("[data-key-err]", "Save your key first. Without it, you can't get back in."); saved.focus(); return; }
    const btn = e.submitter; btn.disabled = true;
    errOut("[data-key-err]");
    try { await SB.signUp(pendingKey); show("name"); }
    catch (err) { errOut("[data-key-err]", friendly(err)); }
    finally { btn.disabled = false; }
  });

  const loginKey = $("#login-key");
  $("[data-loginform]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = SB.clean(loginKey.value);
    if (!SB.isKey(raw)) {
      loginKey.setAttribute("aria-invalid", "true");
      errOut("[data-login-err]", "That doesn't look like a key. It's 24 letters and numbers.");
      loginKey.focus();
      return;
    }
    const btn = e.submitter; btn.disabled = true;
    try {
      await SB.signIn(raw);
      loginKey.value = "";
      loginKey.setAttribute("aria-invalid", "false");
      errOut("[data-login-err]");
      await route();
    } catch (err) {
      errOut("[data-login-err]", /invalid login/i.test(err?.message || "") ? "That key didn't work. Check it and try again." : friendly(err));
    } finally { btn.disabled = false; }
  });

  /* ---------- ghost name ---------- */
  const swatchBox = $("[data-swatches]");
  COLOURS.forEach(([hex, label]) => {
    const b = el("button", "swatch");
    b.type = "button";
    b.style.setProperty("--c", hex);
    b.dataset.c = hex;
    b.setAttribute("aria-label", label);
    b.addEventListener("click", () => pickColour(hex));
    swatchBox.append(b);
  });
  function paint(hex) {
    $$("[data-namecard] .nc-fill").forEach((n) => n.setAttribute("fill", hex));
    $$(".swatch").forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.c === hex)));
  }
  function renderName() {
    const has = Boolean(me);
    $("[data-ageform]").hidden = has;
    $("[data-namecard]").hidden = !has;
    $("[data-name-lead]").textContent = has ? "The only name your bestie will ever see. Try a few until one feels like you." : "The only name your bestie will ever see.";
    if (has) { $("[data-name]").textContent = me.ghost_name; paint(me.colour); }
  }
  $("[data-ageform]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const adult = $("[data-adult]");
    if (!adult.checked) { errOut("[data-age-err]", "boobestie is for people 18 and over."); adult.focus(); return; }
    const btn = e.submitter; btn.disabled = true;
    errOut("[data-age-err]");
    try {
      const pre = COLOURS[1 + Math.floor(Math.random() * (COLOURS.length - 1))][0];
      me = await SB.rpc("create_ghost", { p_colour: pre, p_adult: true });
      menuBtn.hidden = false;
      renderName();
      tell("me", { me });
      $("[data-reroll]").focus();
    } catch (err) { errOut("[data-age-err]", friendly(err)); }
    finally { btn.disabled = false; }
  });
  $("[data-reroll]").addEventListener("click", async (e) => {
    const btn = e.currentTarget, name = $("[data-name]");
    btn.disabled = true;
    errOut("[data-name-err]");
    try {
      name.classList.add("swap");
      const [p] = await Promise.all([SB.rpc("reroll_name"), new Promise((r) => setTimeout(r, 180))]);
      me = p;
      name.textContent = me.ghost_name;
      tell("name", { me });
    } catch (err) { errOut("[data-name-err]", friendly(err)); }
    finally { name.classList.remove("swap"); btn.disabled = false; }
  });
  async function pickColour(hex) {
    paint(hex);
    tell("colour", { colour: hex });
    try { me = await SB.rpc("set_colour", { p_colour: hex }); }
    catch (err) { paint(me.colour); tell("colour", { colour: me.colour }); errOut("[data-name-err]", friendly(err)); }
  }
  $("[data-name-next]").addEventListener("click", () => show(wish?.status === "waiting" ? "waiting" : "questions"));

  /* ---------- the 11 questions: one at a time ---------- */
  const quizBody = $("[data-quiz-body]"), back = $("[data-back]"), count = $("[data-count]"), bar = $("[data-bar]");
  let answers = [], step = 0;
  const draft = () => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); return Array.isArray(d) ? d : []; } catch { return []; } };
  function startQuiz(from) {
    errOut("[data-wish-err]");
    answers = from ? from.slice() : draft();
    step = Math.min(answers.length, Q.length - 1);
    renderQ();
  }
  function untilLocal(pm) {
    const now = new Date(), t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), pm ? 23 : 11, 11, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    return t - now;
  }
  const span = (ms) => {
    const mins = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(mins / 60), m = mins % 60;
    return h ? `${h} h ${m} min` : `${m} min`;
  };
  function renderQ() {
    const q = Q[step];
    count.textContent = `${step + 1} / 11`;
    bar.style.width = `${(step / 11) * 100}%`;
    back.hidden = step === 0;
    tell("step", { step });
    quizBody.replaceChildren();
    const h = el("h2", "q-big", q.q);
    h.tabIndex = -1;
    quizBody.append(h);
    if (q.s) {
      const box = el("div", "range");
      const input = el("input");
      Object.assign(input, { type: "range", min: 1, max: 11, step: 1, value: answers[step] ?? 6 });
      input.setAttribute("aria-label", `${q.s[0]} to ${q.s[1]}`);
      const ends = el("div", "range-ends");
      ends.append(el("span", "", q.s[0]), el("span", "", q.s[1]));
      const next = el("button", "btn dark", "Next");
      next.type = "button";
      next.addEventListener("click", () => answer(Number(input.value)));
      box.append(input, ends, next);
      quizBody.append(box);
    } else {
      const list = el("div", q.clock ? "opts clock-opts" : "opts");
      list.setAttribute("role", "group");
      list.setAttribute("aria-label", q.q);
      q.o.forEach((o, i) => {
        const b = el("button", "opt");
        b.type = "button";
        if (q.clock) {
          b.append(el("b", "", `11:11 ${i ? "pm" : "am"}`), el("span", "", `${i ? "Night" : "Morning"} · in ${span(untilLocal(i === 1))}`));
        } else b.textContent = o;
        if (answers[step] === i) b.classList.add("picked");
        b.addEventListener("click", () => answer(i));
        list.append(b);
      });
      quizBody.append(list);
      if (q.clock) quizBody.append(el("p", "q-note", "Your own time, wherever you are."));
    }
    h.focus({ preventScroll: true });
  }
  function answer(v) {
    answers[step] = v;
    answers.length = step + 1;
    localStorage.setItem(DRAFT, JSON.stringify(answers));
    if (step < Q.length - 1) { step++; renderQ(); return; }
    saveWish();
  }
  back.addEventListener("click", () => { if (step > 0) { step--; renderQ(); } });
  async function saveWish() {
    quizBody.replaceChildren(el("p", "q-note", "Saving your answers…"));
    try {
      wish = await SB.rpc("make_wish", { p_answers: answers, p_tz: TZ });
      localStorage.removeItem(DRAFT);
      show("waiting");
    } catch (err) {
      renderQ();
      errOut("[data-wish-err]", `${friendly(err)} Your answers are kept: pick again to retry.`);
    }
  }
  $("[data-redo]").addEventListener("click", () => { show("questions"); startQuiz(wish?.answers || []); });

  /* ---------- waiting for 11:11 ---------- */
  const wTime = $("[data-w-time]"), wWhen = $("[data-w-when]"), wNext = $("[data-w-next]"), wMsg = $("[data-w-msg]");
  const WAIT_MSG = "At your 11:11, you are matched with one bestie. Come back then: your key logs you in on any device.";
  function startWaiting(note) {
    clearInterval(waitTimer); clearTimeout(revealTimer);
    if (!wish) return;
    wMsg.textContent = note || WAIT_MSG;
    $("[data-redo]").hidden = wish.status !== "waiting";
    const at = new Date(wish.slot).getTime();
    tell("waiting", { pick: wish.pick });
    const day = new Date(at).toLocaleDateString(undefined, { weekday: "long" });
    const today = new Date().toDateString() === new Date(at).toDateString();
    wWhen.textContent = `${wish.pick === "am" ? "Morning" : "Night"} · ${today ? "today" : day}`;
    wTime.setAttribute("aria-label", `11:11 ${wish.pick}`);
    const tick = () => {
      const left = at - Date.now();
      wNext.innerHTML = left > 30e3 ? `Your bestie arrives in <b>${span(left)}</b>.` : "It's almost 11:11…";
    };
    tick();
    waitTimer = setInterval(tick, 15000);
    // a few seconds after 11:11, look for the match (spread out so everyone doesn't ask at once)
    revealTimer = setTimeout(checkReveal, Math.max(0, at - Date.now()) + 3000 + Math.random() * 7000);
  }
  async function checkReveal() {
    try {
      match = (await SB.rpc("my_match"))?.[0] || null;
      if (match?.status === "open") return show("chat");
      wish = await SB.rpc("refresh_wish");
      startWaiting("No bestie this time. Your answers carry over to the next 11:11, so there's nothing to do.");
    } catch { revealTimer = setTimeout(checkReveal, 30000); }
  }
  // coming back to the tab after a while: re-check where we are
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !$("[data-screen=waiting]").hidden && wish && Date.now() >= new Date(wish.slot).getTime()) checkReveal();
  });

  /* ---------- you are matched: the chat ---------- */
  const thread = $("[data-thread]"), notice = $("[data-notice]"), msg = $("#msg");
  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  function addMessage(m) {
    if (thread.querySelector(`[data-id="${m.id}"]`)) return;
    const b = el("p", `msg ${m.sender === me.id ? "me" : "them"}${m.hidden ? " hid" : ""}`, m.body);
    b.dataset.id = m.id;
    b.title = timeFmt.format(new Date(m.created_at));
    thread.append(b);
    tell("message", { mine: m.sender === me.id });
    thread.scrollTop = thread.scrollHeight;
  }
  async function openChat() {
    if (!match) return;
    $("[data-c-name]").textContent = match.partner_name;
    $("[data-c-fill]").setAttribute("fill", match.partner_colour);
    $("[data-c-sub]").textContent = match.partner_here ? "Your bestie · anonymous" : "Arrives at their own 11:11";
    const intro = el("div", "intro");
    intro.append(el("p", "sys", `You are matched at 11:11. Say hi to ${match.partner_name}.`));
    if (!match.partner_here) intro.append(el("p", "sys", "Their 11:11 hasn't come yet. They'll see your messages when it does."));
    thread.replaceChildren(intro);
    try {
      if (!wish?.answers) await loadWish(); // my own answers, to word what we share
      const common = await SB.rpc("in_common", { p_match: match.id });
      if (common?.length) {
        const ul = el("ul", "common");
        common.slice(0, 4).forEach((i) => {
          const q = Q[i - 1], mine = wish?.answers?.[i - 1];
          ul.append(el("li", "", q.c(q.o ? q.o[mine] ?? "" : "")));
        });
        intro.append(el("p", "common-h", "What you have in common"), ul);
      }
    } catch { /* not essential */ }
    const { data } = await sb.from("messages").select("*").eq("match_id", match.id).order("created_at").limit(500);
    (data || []).forEach(addMessage);
    if (!chatSub) {
      chatSub = sb.channel(`chat-${match.id}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${match.id}` }, (p) => addMessage(p.new))
        .subscribe();
    }
    clearInterval(pollTimer);
    pollTimer = setInterval(checkMatch, 30000); // notices the chat ending and the bestie arriving
  }
  async function checkMatch() {
    try {
      const m = (await SB.rpc("my_match"))?.[0];
      if (!m || m.id !== match?.id) return;
      if (m.status === "ended") return ended(false);
      if (m.partner_here && !match.partner_here) { match = m; tell("arrived"); $("[data-c-sub]").textContent = "Your bestie · anonymous"; }
    } catch { /* try again next time */ }
  }
  function stopChat() {
    clearInterval(pollTimer);
    if (chatSub) { sb.removeChannel(chatSub); chatSub = null; }
  }
  // my latest wish: while matched, that's the one behind the match
  async function loadWish() {
    const { data } = await sb.from("wishes").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    wish = data;
  }
  $("[data-compose]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = msg.value.trim();
    if (!text || !match) return;
    msg.value = "";
    const { data, error } = await sb.from("messages").insert({ match_id: match.id, body: text }).select().single();
    if (error) {
      msg.value = text;
      await checkMatch();
      notice.textContent = friendly(error); notice.hidden = false;
      return;
    }
    notice.textContent = "Numbers, handles and links are hidden, so you both stay ghosts.";
    notice.hidden = !data.hidden;
    addMessage(data);
  });
  async function ended(byMe, reported) {
    stopChat();
    match = null;
    wish = await SB.rpc("refresh_wish");
    $("[data-e-title]").innerHTML = byMe ? (reported ? "Reported. You won't see them <em>again.</em>" : "You left the <em>chat.</em>") : "This chat has <em>ended.</em>";
    show("ended");
  }
  $("[data-e-ok]").addEventListener("click", () => show(wish?.id ? "waiting" : "questions"));

  /* ---------- sheets: menu, leave, delete ---------- */
  const menuSheet = $("[data-menu-sheet]"), leaveSheet = $("[data-leave-sheet]"), deleteSheet = $("[data-delete-sheet]");
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  menuBtn.addEventListener("click", () => { $("[data-menu-name]").textContent = me ? `You are ${me.ghost_name}.` : ""; menuSheet.showModal(); });
  $("[data-logout]").addEventListener("click", async () => {
    menuSheet.close();
    stopChat();
    await SB.signOut();
    me = wish = match = null;
    localStorage.removeItem(DRAFT);
    show("start");
  });
  $("[data-delete]").addEventListener("click", () => { menuSheet.close(); deleteSheet.showModal(); });
  $("[data-delete-yes]").addEventListener("click", async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      await SB.rpc("delete_me");
      deleteSheet.close();
      stopChat();
      await SB.client.auth.signOut({ scope: "local" }); // the account is gone, so only forget it on this device
      me = wish = match = null;
      localStorage.removeItem(DRAFT);
      show("start");
    } catch (err) { alert(friendly(err)); }
    finally { btn.disabled = false; }
  });
  const reportBox = $("[data-report]"), reasonWrap = $("[data-reason-wrap]"), reason = $("[data-reason]");
  reportBox.addEventListener("change", () => { reasonWrap.hidden = !reportBox.checked; $("[data-leave-yes]").textContent = reportBox.checked ? "Report and leave" : "Leave chat"; });
  $("[data-leave]").addEventListener("click", () => { reportBox.checked = false; reason.value = ""; reasonWrap.hidden = true; $("[data-leave-yes]").textContent = "Leave chat"; leaveSheet.showModal(); });
  $("[data-leave-yes]").addEventListener("click", async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    const rep = reportBox.checked;
    try {
      await SB.rpc("leave_match", { p_match: match.id, p_report: rep, p_reason: rep ? reason.value.trim() : "" });
      leaveSheet.close();
      await ended(true, rep);
    } catch (err) { leaveSheet.close(); notice.textContent = friendly(err); notice.hidden = false; }
    finally { btn.disabled = false; }
  });

  /* ---------- go ---------- */
  if (!SB.ready) {
    $("[data-loading-msg]").textContent = "We're getting things ready. Please try again in a little while.";
    return;
  }
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT" && me) { me = null; show("start"); } });
  route().catch((err) => { $("[data-loading-msg]").textContent = friendly(err); });
})();
