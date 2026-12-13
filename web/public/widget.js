// Vizzo: widgetul de chat. Se pune pe orice site cu un singur rând:
// <script src="https://vizzo.ro/widget.js" data-clinic="slug-clinica" async></script>
(() => {
  const script = document.currentScript;
  const clinic = script && script.dataset.clinic;
  if (!clinic || window.Vizzo) return;
  const base = new URL(script.src).origin;
  const store = (() => { try { return window.sessionStorage; } catch { return null; } })();
  const KEY = `vizzo:${clinic}`;
  const saved = (() => { try { return JSON.parse(store?.getItem(KEY) || "null"); } catch { return null; } })();
  const state = saved || { id: crypto.randomUUID(), history: [], open: false };
  const save = () => { try { store?.setItem(KEY, JSON.stringify(state)); } catch { /* mod privat */ } };

  const host = document.createElement("div");
  host.style.cssText = "position:relative;z-index:2147483000";
  const root = host.attachShadow({ mode: "open" }); // stilurile site-ului nu strică widgetul și invers
  document.body.appendChild(host);

  root.innerHTML = `<style>
    :host { --brand: #1F6B52; --ink: #0F100D; --ink2: #55584F; --rule: #DCDDD6; --ground: #F4F4F0;
      font: 16px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); }
    [hidden] { display: none !important; }
    * { box-sizing: border-box; }
    button { font: inherit; cursor: pointer; }
    :focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
    .launcher { position: fixed; right: 20px; bottom: 20px; display: flex; align-items: center; gap: 10px; padding: 0 20px 0 16px;
      height: 56px; border: 0; border-radius: 28px; background: var(--ink); color: #fff; font-weight: 600;
      box-shadow: 0 8px 24px rgb(15 16 13 / .22); transition: transform .2s ease-out; }
    .launcher:hover { transform: translateY(-2px); }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: #3ECF8E; box-shadow: 0 0 0 3px rgb(62 207 142 / .25); }
    .panel { position: fixed; right: 16px; bottom: 88px; width: min(400px, calc(100vw - 32px)); height: min(620px, calc(100dvh - 112px));
      display: flex; flex-direction: column; background: #fff; border: 1px solid var(--rule); border-radius: 16px;
      box-shadow: 0 24px 64px rgb(15 16 13 / .18); overflow: hidden; }
    @media (max-width: 480px) { .panel { inset: 0; width: auto; height: 100dvh; border-radius: 0; border: 0; } }
    header { display: flex; align-items: center; gap: 12px; padding: 16px 16px 14px; border-bottom: 1px solid var(--rule); }
    .mark { width: 40px; height: 40px; border-radius: 10px; background: var(--brand); color: #fff; display: grid; place-items: center; font-weight: 700; flex: none; }
    header div { flex: 1; min-width: 0; }
    header strong { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    header span { color: var(--ink2); display: flex; align-items: center; gap: 6px; }
    .close { width: 44px; height: 44px; border: 0; background: none; border-radius: 10px; color: var(--ink2); display: grid; place-items: center; }
    .close:hover { background: var(--ground); }
    .log { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; background: var(--ground); }
    .log p { margin: 0; padding: 10px 14px; border-radius: 14px; max-width: 86%; white-space: pre-wrap; overflow-wrap: anywhere; }
    .assistant { background: #fff; border: 1px solid var(--rule); align-self: flex-start; border-bottom-left-radius: 4px; }
    .user { background: var(--ink); color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
    .booked { border-color: var(--brand); background: #fff; font-weight: 500; }
    .wait { color: var(--ink2); }
    .error { background: #FDF1F0; color: #8A1C15; border: 1px solid #F2C9C5; align-self: flex-start; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 16px 12px; background: var(--ground); }
    .chips button { min-height: 44px; padding: 0 14px; border: 1px solid var(--rule); background: #fff; border-radius: 22px; color: var(--ink); }
    .chips button:hover { border-color: var(--ink); }
    form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--rule); background: #fff; }
    input { flex: 1; min-width: 0; height: 48px; padding: 0 14px; border: 1px solid var(--rule); border-radius: 12px; font: inherit; color: inherit; }
    input:focus { border-color: var(--ink); outline: none; }
    form button { height: 48px; padding: 0 18px; border: 0; border-radius: 12px; background: var(--brand); color: #fff; font-weight: 600; }
    form button:disabled { opacity: .5; cursor: default; }
    .note { margin: 0; padding: 0 16px 12px; color: var(--ink2); background: #fff; }
    .note a { color: inherit; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) { .launcher { transition: none; } }
  </style>
  <button class="launcher" aria-expanded="false" aria-controls="vz-panel"><span class="dot" aria-hidden="true"></span><span>Programează-te online</span></button>
  <section class="panel" id="vz-panel" role="dialog" aria-modal="false" aria-labelledby="vz-title" hidden>
    <header><span class="mark" aria-hidden="true">V</span><div><strong id="vz-title">Asistent virtual</strong><span><span class="dot" aria-hidden="true"></span>Răspunde acum, inclusiv noaptea</span></div>
      <button class="close" aria-label="Închide chatul"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div class="log" role="log" aria-live="polite"></div>
    <div class="chips"></div>
    <form><label class="sr" for="vz-msg">Mesajul dumneavoastră</label>
      <input id="vz-msg" autocomplete="off" maxlength="1000" placeholder="Scrieți un mesaj…"><button>Trimite</button></form>
    <p class="note">Asistent AI. Datele sunt folosite doar pentru răspuns și programare. <a href="${base}/confidentialitate" target="_blank" rel="noopener">Confidențialitate</a></p>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const panel = $(".panel"), launcher = $(".launcher"), log = $(".log"), form = $("form"), input = $("input"), send = $("form button"), chips = $(".chips");
  let greeting = "Bună ziua! Vă pot spune programul, prețurile sau vă pot face o programare.";

  const add = (cls, text) => {
    const p = document.createElement("p");
    p.className = cls;
    p.textContent = text;
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
    return p;
  };
  const render = () => {
    log.textContent = "";
    add("assistant", greeting);
    for (const m of state.history) add(m.role + (m.booked ? " booked" : ""), m.content);
    chips.hidden = state.history.length > 0;
  };
  const toggle = (open = panel.hidden) => {
    panel.hidden = !open;
    launcher.hidden = open && matchMedia("(max-width: 480px)").matches;
    launcher.setAttribute("aria-expanded", String(open));
    state.open = open; save();
    if (open) input.focus(); else launcher.focus();
  };
  launcher.onclick = () => toggle();
  $(".close").onclick = () => toggle(false);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) toggle(false); });
  window.Vizzo = { open: () => toggle(true) };

  for (const t of ["Vreau o programare", "Cât costă o consultație?", "Care e programul?"]) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = t;
    b.onclick = () => { input.value = t; form.requestSubmit(); };
    chips.appendChild(b);
  }

  fetch(`${base}/api/widget/${encodeURIComponent(clinic)}`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((c) => {
      if (/^#[0-9a-f]{6}$/i.test(c.accent)) host.style.setProperty("--brand", c.accent);
      $("#vz-title").textContent = c.name;
      $(".mark").textContent = (c.name || "V").trim()[0].toUpperCase();
      greeting = c.greeting || greeting;
      render();
      if (state.open) toggle(true);
    })
    .catch(() => { launcher.hidden = true; }); // clinică inexistentă sau suspendată: nu afișăm nimic

  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;
    input.value = "";
    chips.hidden = true;
    add("user", text);
    state.history.push({ role: "user", content: text });
    const wait = add("assistant wait", "Scriu…");
    send.disabled = true;
    try {
      const r = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinic, conversationId: state.id, messages: state.history.map(({ role, content }) => ({ role, content })) }),
      });
      const d = await r.json().catch(() => ({}));
      wait.remove();
      if (!r.ok) throw new Error(d.error);
      state.history.push({ role: "assistant", content: d.reply, booked: !!d.booking });
      add("assistant" + (d.booking ? " booked" : ""), d.reply);
    } catch (err) {
      wait.remove();
      state.history.pop(); // mesajul nereușit nu rămâne în conversație; pacientul poate reîncerca
      add("error", (err && err.message) || "Nu mă pot conecta. Încercați din nou.");
      input.value = text;
    } finally {
      save();
      send.disabled = false;
      input.focus();
    }
  };
})();
