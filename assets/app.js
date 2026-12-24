/* Shared client: Supabase, device id, helpers. Used by portal.html and admin.html. */
const A = window.ACADEMY;
const DEVICE = (() => {
  const k = "ya_device_v2";
  try {
    let v = localStorage.getItem(k);
    if (!v) { v = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); localStorage.setItem(k, v); }
    return v;
  } catch { return "nostore-" + Math.random().toString(36).slice(2); }
})();
/* Opened from a password-reset email link? (read before the client clears the URL) */
const IS_RECOVERY = /type=recovery/.test(location.hash);
const sb = supabase.createClient(A.supabaseUrl, A.supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "ya-academy-auth" },
});
/* Bot protection: Cloudflare Turnstile. Captcha.token(form) returns a fresh one-time token,
   undefined when no site key is set (protection off), or null when the check failed.
   Each form gets its own widget, started as soon as the page opens (Captcha.warm), so the check
   is usually done before the person presses Login. A failed check retries by itself a few times
   (iPhone / iCloud Private Relay sometimes fail the first try). */
const Captcha = (() => {
  const key = A.turnstileSiteKey; let ready = null;
  const W = new Map(); // form -> { id, tok, at, waiters, fails }
  const load = () => !key ? Promise.resolve(false) : (ready ??= new Promise((res) => {
    window.__tsLoad = () => res(true);
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__tsLoad&render=explicit"; s.async = true;
    s.onerror = () => { ready = null; res(false); }; document.head.append(s);
  }));
  const FRESH = 240000; // tokens live 300s; use them only while comfortably fresh
  const settle = (w, v) => { const ws = w.waiters; w.waiters = []; ws.forEach((f) => f(v)); };
  /* Draw a brand-new widget in the form's slot (a fresh widget is more reliable than turnstile.reset) */
  function draw(w) {
    try { if (w.id != null) turnstile.remove(w.id); } catch {}
    w.slot.innerHTML = ""; const el = document.createElement("div"); w.slot.append(el);
    w.tok = null; w.gen++; w.started = Date.now(); const gen = w.gen;
    w.id = turnstile.render(el, {
      sitekey: key, appearance: "interaction-only", theme: "light", retry: "auto", "retry-interval": 1500, "refresh-expired": "auto",
      callback: (v) => { if (gen !== w.gen) return; w.fails = 0; if (w.waiters.length) settle(w, v); else { w.tok = v; w.at = Date.now(); } },
      "expired-callback": () => { if (gen === w.gen) w.tok = null; },
      "error-callback": () => {
        if (gen !== w.gen) return true;
        w.tok = null; w.fails++;
        if (w.fails <= 3) { setTimeout(() => { if (gen === w.gen) draw(w); }, 1200); return true; }
        settle(w, null); return true;
      },
    });
  }
  async function widget(form) {
    let w = W.get(form); if (w) return w;
    if (!(await load())) return null;
    let slot = form.querySelector(".ts-slot");
    if (!slot) { slot = document.createElement("div"); slot.className = "ts-slot"; form.querySelector("button[type=submit], #forgot")?.before(slot); }
    w = { id: null, slot, tok: null, at: 0, started: 0, waiters: [], fails: 0, gen: 0 }; W.set(form, w);
    draw(w);
    return w;
  }
  /* Start the check in the background for a form that is on screen */
  function warm(form) { if (key && form) widget(form).catch(() => {}); }
  async function token(form) {
    if (!key) return undefined;
    const w = await widget(form); if (!w) return null;
    if (w.tok && Date.now() - w.at < FRESH) {
      const v = w.tok; w.tok = null;
      setTimeout(() => draw(w), 0); // get the next one ready (signup needs two, and a wrong password needs a new try)
      return v;
    }
    if (w.fails > 3 || (!w.waiters.length && Date.now() - w.started > 10000)) { w.fails = 0; draw(w); } // stuck or given up: start over
    return new Promise((res) => {
      const t = setTimeout(() => { w.waiters = w.waiters.filter((f) => f !== done); res(null); }, 45000);
      const done = (v) => { clearTimeout(t); res(v); setTimeout(() => draw(w), 0); };
      w.waiters.push(done);
    });
  }
  return { token, warm, on: !!key };
})();
const CAPTCHA_FAIL = "Security check poora nahi hua. Page refresh kar ke dobara try karein.";
function deviceLabel() {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Browser";
  return `${br} on ${os}`;
}
function toast(msg, ms = 2800) {
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), ms);
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rs = (n) => "Rs " + Number(n).toLocaleString("en-US");
const fmtDate = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });
async function fn(name, body) {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(`${A.supabaseUrl}/functions/v1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: A.supabaseKey, Authorization: `Bearer ${session?.access_token || A.supabaseKey}` },
    body: JSON.stringify(body || {}),
  });
  let data = null; try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}
/* Show/hide eye button on every password field (login, signup, new password, admin) */
(function addEyes() {
  const eye = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const off = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  document.querySelectorAll('input[type="password"]').forEach((inp) => {
    if (inp.dataset.eye) return; inp.dataset.eye = "1";
    const wrap = document.createElement("div"); wrap.style.cssText = "position:relative";
    inp.parentNode.insertBefore(wrap, inp); wrap.append(inp);
    inp.style.paddingRight = "48px";
    const b = document.createElement("button");
    b.type = "button"; b.innerHTML = eye; b.setAttribute("aria-label", "Password dikhayein");
    b.style.cssText = "position:absolute;right:4px;top:50%;transform:translateY(-50%);width:40px;height:40px;display:grid;place-items:center;border:0;background:none;color:inherit;opacity:.65;cursor:pointer;border-radius:10px";
    b.onclick = () => { const show = inp.type === "password"; inp.type = show ? "text" : "password"; b.innerHTML = show ? off : eye; b.setAttribute("aria-label", show ? "Password chhupayein" : "Password dikhayein"); inp.focus(); };
    wrap.append(b);
  });
})();
